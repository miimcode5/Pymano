import type { Backend, IdentityInput, SignUpInput, SubmitVerificationInput } from './backend'
import { buildChallenge, contractReference, invitationToken, randomHex, sha256Hex } from './crypto'
import { deriveContractStatus, documentFingerprint } from './flow'
import { getBlob, putBlob } from './idb'
import { CONTRACT_TEMPLATES } from './templates'
import type {
  AdminStats,
  AuditLog,
  Contract,
  ContractData,
  ContractInvitation,
  ContractSignature,
  ContractTemplate,
  IdentityProfile,
  Notification,
  Profile,
  SessionUser,
  UserRole,
  VerificationRequest,
  VerificationStatus,
} from './types'
import { INVITATION_TTL_DAYS, CHALLENGE_TTL_MINUTES } from './config'

/* ------------------------------------------------------------------------- *
 * Local demo backend — used only when Supabase keys are not configured.
 * Everything lives in the browser (localStorage + IndexedDB). It is clearly
 * labelled in the UI as "حالت نمایشی" and never presented as a production
 * backend.
 * ------------------------------------------------------------------------- */

const STORE_KEY = 'peymano.demo.v1'
const SESSION_KEY = 'peymano.demo.session'

interface DemoDB {
  version: 1
  users: Profile[]
  credentials: Record<string, { salt: string; hash: string }>
  identities: Record<string, IdentityProfile>
  templates: ContractTemplate[]
  contracts: Contract[]
  invitations: ContractInvitation[]
  verifications: VerificationRequest[]
  signatures: ContractSignature[]
  notifications: Notification[]
  audit: AuditLog[]
  challenges: Record<string, { challenge: string; expiresAt: string }>
  seq: { contract: number; verification: number }
}

const now = () => new Date().toISOString()

// Salted SHA-256 of the demo password "Peymano@1404" for the two seed accounts.
const SEED_SALT = 'p3ym4n0S34l7'
const SEED_HASH = '3dc7f0a0f1a40b4fd9c55151adf5eb0841a3818609573c78cd0208f5d0a42488'

function uid(): string {
  return crypto.randomUUID()
}

function load(): DemoDB {
  const raw = localStorage.getItem(STORE_KEY)
  if (raw) {
    try {
      return JSON.parse(raw) as DemoDB
    } catch {
      localStorage.removeItem(STORE_KEY)
    }
  }
  return seed()
}

function persist(db: DemoDB) {
  localStorage.setItem(STORE_KEY, JSON.stringify(db))
}

async function hashPassword(salt: string, password: string) {
  return sha256Hex(`${salt}::${password}`)
}

function seed(): DemoDB {
  const templates: ContractTemplate[] = CONTRACT_TEMPLATES.map((t, i) => ({
    ...t,
    id: `tpl_${t.slug}`,
    sort: i + 1,
  }))
  const db: DemoDB = {
    version: 1,
    users: [],
    credentials: {},
    identities: {},
    templates,
    contracts: [],
    invitations: [],
    verifications: [],
    signatures: [],
    notifications: [],
    audit: [],
    challenges: {},
    seq: { contract: 0, verification: 0 },
  }
  const withPassword = (email: string, name: string, role: UserRole) => {
    const id = uid()
    const parts = name.split(' ')
    db.users.push({
      id,
      email,
      first_name: parts[0],
      last_name: parts.slice(1).join(' '),
      full_name: name,
      phone: '',
      city: '',
      avatar_seed: id,
      role,
      created_at: now(),
    })
    // Demo accounts share one salted SHA-256 digest; the password is only
    // published on the demo sign-in screen. Never used in Supabase mode.
    db.credentials[id] = { salt: SEED_SALT, hash: SEED_HASH }
    return id
  }
  withPassword('admin@peymano.ir', 'مدیر سامانه', 'super_admin')
  withPassword('reviewer@peymano.ir', 'کارشناس بررسی', 'reviewer')
  persist(db)
  return db
}

export class DemoBackend implements Backend {
  mode = 'demo' as const

  private db(): DemoDB {
    return load()
  }

  private save(db: DemoDB) {
    persist(db)
  }

  private sessionId(): string | null {
    return localStorage.getItem(SESSION_KEY)
  }

  private requireUser(db: DemoDB): Profile {
    const id = this.sessionId()
    const user = id ? db.users.find((u) => u.id === id) : null
    if (!user) throw new Error('برای ادامه باید وارد حساب کاربری شوید.')
    return user
  }

  private notify(db: DemoDB, userId: string, title: string, body: string, category: Notification['category'], path: string | null) {
    db.notifications.unshift({
      id: uid(),
      user_id: userId,
      title,
      body,
      category,
      related_path: path,
      read_at: null,
      created_at: now(),
    })
  }

  private admins(db: DemoDB): Profile[] {
    return db.users.filter((u) => u.role !== 'user')
  }

  private audit(db: DemoDB, actor: Profile | null, action: string, entity: string, entityId: string | null, meta: Record<string, unknown> = {}) {
    db.audit.unshift({
      id: uid(),
      actor_id: actor?.id ?? null,
      actor_name: actor?.full_name ?? 'سیستم',
      action,
      entity,
      entity_id: entityId,
      meta,
      created_at: now(),
    })
  }

  private sessionUser(db: DemoDB, user: Profile): SessionUser {
    return {
      profile: user,
      identity: db.identities[user.id] ?? null,
      verification: db.verifications.find((v) => v.user_id === user.id) ?? null,
    }
  }

  private verificationsMap(db: DemoDB): Record<string, VerificationStatus> {
    return db.verifications.reduce<Record<string, VerificationStatus>>((acc, v) => {
      if (v.status !== 'not_started') acc[v.user_id] = v.status
      return acc
    }, {})
  }

  private refreshContract(db: DemoDB, contract: Contract): Contract {
    const status = deriveContractStatus(contract, {
      verifications: this.verificationsMap(db),
      signatures: db.signatures.filter((s) => s.contract_id === contract.id),
    })
    const next: Contract = {
      ...contract,
      status,
      completed_at: status === 'completed' ? contract.completed_at ?? now() : contract.completed_at,
      updated_at: now(),
    }
    db.contracts = db.contracts.map((c) => (c.id === contract.id ? next : c))
    return next
  }

  async signUp(input: SignUpInput): Promise<{ needsEmailConfirmation: boolean }> {
    const db = this.db()
    const email = input.email.trim().toLowerCase()
    if (db.users.some((u) => u.email === email)) {
      throw new Error('این ایمیل قبلاً ثبت شده است.')
    }
    const id = uid()
    const salt = randomHex(8)
    const hash = await hashPassword(salt, input.password)
    const parts = input.fullName.trim().split(/\s+/)
    const profile: Profile = {
      id,
      email,
      first_name: parts[0] ?? '',
      last_name: parts.slice(1).join(' '),
      full_name: input.fullName.trim(),
      phone: input.phone ?? '',
      city: '',
      avatar_seed: id,
      role: 'user',
      created_at: now(),
    }
    db.users.push(profile)
    db.credentials[id] = { salt, hash }
    db.identities[id] = {
      user_id: id,
      legal_name: '',
      national_id: '',
      birth_date: '',
      phone: input.phone ?? '',
      address: '',
      postal_code: '',
      consent_version: '',
      consent_at: null,
      verification_status: 'profile_incomplete',
    }
    this.notify(db, id, 'به پیمانو خوش آمدید', 'برای شروع، اطلاعات هویتی خود را تکمیل کنید.', 'system', '/onboarding/identity')
    for (const admin of this.admins(db)) {
      this.notify(db, admin.id, 'کاربر جدید ثبت‌نام کرد', `${profile.full_name} به پیمانو پیوست.`, 'admin', '/admin/users')
    }
    this.audit(db, profile, 'user.sign_up', 'profile', id)
    this.save(db)
    localStorage.setItem(SESSION_KEY, id)
    return { needsEmailConfirmation: false }
  }

  async signIn(input: { email: string; password: string }): Promise<SessionUser> {
    const db = this.db()
    const email = input.email.trim().toLowerCase()
    const user = db.users.find((u) => u.email === email)
    if (!user) throw new Error('ایمیل یا گذرواژه نادرست است.')
    const cred = db.credentials[user.id]
    if (!cred) throw new Error('ایمیل یا گذرواژه نادرست است.')
    const hash = await hashPassword(cred.salt, input.password)
    if (hash !== cred.hash) throw new Error('ایمیل یا گذرواژه نادرست است.')
    localStorage.setItem(SESSION_KEY, user.id)
    this.audit(db, user, 'user.sign_in', 'profile', user.id)
    this.save(db)
    return this.sessionUser(db, user)
  }

  async signOut(): Promise<void> {
    localStorage.removeItem(SESSION_KEY)
  }

  async currentUser(): Promise<SessionUser | null> {
    const db = this.db()
    const id = this.sessionId()
    if (!id) return null
    const user = db.users.find((u) => u.id === id)
    return user ? this.sessionUser(db, user) : null
  }

  async sendPasswordReset(): Promise<void> {
    await new Promise((r) => setTimeout(r, 400))
  }

  async updateProfile(patch: Partial<Pick<Profile, 'first_name' | 'last_name' | 'phone' | 'city' | 'avatar_seed'>>): Promise<void> {
    const db = this.db()
    const user = this.requireUser(db)
    const updated: Profile = {
      ...user,
      ...patch,
      full_name: `${patch.first_name ?? user.first_name} ${patch.last_name ?? user.last_name}`.trim(),
    }
    db.users = db.users.map((u) => (u.id === user.id ? updated : u))
    this.audit(db, updated, 'profile.update', 'profile', user.id)
    this.save(db)
  }

  async saveIdentity(input: IdentityInput): Promise<void> {
    const db = this.db()
    const user = this.requireUser(db)
    const existing = db.identities[user.id]
    if (existing?.verification_status === 'approved' && existing.national_id !== input.nationalId) {
      throw new Error('کد ملی تأییدشده قابل تغییر نیست؛ برای تغییر، فرایند احراز هویت مجدد لازم است.')
    }
    db.identities[user.id] = {
      user_id: user.id,
      legal_name: input.legalName,
      national_id: input.nationalId,
      birth_date: input.birthDate,
      phone: input.phone,
      address: input.address,
      postal_code: input.postalCode,
      consent_version: input.consentVersion,
      consent_at: now(),
      verification_status: existing?.verification_status === 'approved' ? 'approved' : 'waiting_for_submission',
    }
    this.audit(db, user, 'identity.save', 'identity_profile', user.id)
    this.save(db)
  }

  async templates(): Promise<ContractTemplate[]> {
    return this.db().templates.filter((t) => t.enabled).sort((a, b) => a.sort - b.sort)
  }

  async saveTemplate(input: { slug: string; title?: string; description?: string; enabled?: boolean }): Promise<void> {
    const db = this.db()
    const user = this.requireUser(db)
    if (user.role === 'user') throw new Error('دسترسی مجاز نیست.')
    db.templates = db.templates.map((t) =>
      t.slug === input.slug
        ? { ...t, title: input.title ?? t.title, description: input.description ?? t.description, enabled: input.enabled ?? t.enabled }
        : t,
    )
    this.audit(db, user, 'template.update', 'contract_template', input.slug)
    this.save(db)
  }

  async contracts(): Promise<Contract[]> {
    const db = this.db()
    const user = this.requireUser(db)
    return db.contracts
      .filter((c) => c.owner_id === user.id || c.data.parties.second.user_id === user.id)
      .sort((a, b) => (a.updated_at < b.updated_at ? 1 : -1))
  }

  async allContracts(): Promise<Contract[]> {
    const db = this.db()
    const user = this.requireUser(db)
    if (user.role === 'user') throw new Error('دسترسی مجاز نیست.')
    return [...db.contracts].sort((a, b) => (a.updated_at < b.updated_at ? 1 : -1))
  }

  async contract(id: string): Promise<Contract | null> {
    const db = this.db()
    const user = this.requireUser(db)
    const c = db.contracts.find((x) => x.id === id)
    if (!c) return null
    const allowed = c.owner_id === user.id || c.data.parties.second.user_id === user.id || user.role !== 'user'
    return allowed ? c : null
  }

  async createContract(input: { templateSlug: string; title: string; data: ContractData }): Promise<Contract> {
    const db = this.db()
    const user = this.requireUser(db)
    db.seq.contract += 1
    const contract: Contract = {
      id: uid(),
      reference: contractReference(db.seq.contract),
      owner_id: user.id,
      template_slug: input.templateSlug,
      title: input.title,
      status: 'draft',
      version: 1,
      data: input.data,
      created_at: now(),
      updated_at: now(),
      completed_at: null,
      document_hash: null,
    }
    db.contracts.unshift(contract)
    this.audit(db, user, 'contract.create', 'contract', contract.id, { reference: contract.reference })
    this.save(db)
    return contract
  }

  async updateContract(id: string, patch: { data?: ContractData; title?: string; status?: Contract['status'] }): Promise<Contract> {
    const db = this.db()
    const user = this.requireUser(db)
    const c = db.contracts.find((x) => x.id === id)
    if (!c) throw new Error('قرارداد یافت نشد.')
    if (c.owner_id !== user.id && user.role === 'user') throw new Error('ویرایش این قرارداد مجاز نیست.')
    if (c.status === 'completed') throw new Error('نسخه تکمیل‌شده قابل ویرایش نیست؛ برای تغییر، نسخه جدید بسازید.')
    let next: Contract = {
      ...c,
      data: patch.data ?? c.data,
      title: patch.title ?? c.title,
      status: patch.status ?? c.status,
      updated_at: now(),
    }
    if (patch.status && patch.status !== 'draft') {
      next = this.refreshContract(db, next)
    } else {
      db.contracts = db.contracts.map((x) => (x.id === id ? next : x))
    }
    this.save(db)
    return next
  }

  async deleteContract(id: string): Promise<void> {
    const db = this.db()
    const user = this.requireUser(db)
    const c = db.contracts.find((x) => x.id === id)
    if (!c || c.owner_id !== user.id) throw new Error('حذف این قرارداد مجاز نیست.')
    if (c.status !== 'draft') throw new Error('تنها پیش‌نویس‌ها قابل حذف هستند.')
    db.contracts = db.contracts.filter((x) => x.id !== id)
    this.audit(db, user, 'contract.delete_draft', 'contract', id)
    this.save(db)
  }

  async createInvitation(contractId: string, email: string): Promise<ContractInvitation> {
    const db = this.db()
    const user = this.requireUser(db)
    const c = db.contracts.find((x) => x.id === contractId)
    if (!c) throw new Error('قرارداد یافت نشد.')
    if (c.owner_id !== user.id) throw new Error('فقط طرف اول می‌تواند دعوت ایجاد کند.')
    const token = invitationToken()
    const invitation: ContractInvitation = {
      id: uid(),
      contract_id: contractId,
      token,
      token_hash: await sha256Hex(token),
      email: email.trim().toLowerCase(),
      expires_at: new Date(Date.now() + INVITATION_TTL_DAYS * 864e5).toISOString(),
      used_at: null,
      revoked_at: null,
      created_at: now(),
    }
    db.invitations.unshift(invitation)
    c.data.parties.second.email = email.trim().toLowerCase()
    this.audit(db, user, 'invitation.create', 'contract_invitation', invitation.id, { contract: c.reference })
    this.save(db)
    return invitation
  }

  async invitations(contractId: string): Promise<ContractInvitation[]> {
    const db = this.db()
    this.requireUser(db)
    return db.invitations.filter((i) => i.contract_id === contractId)
  }

  async revokeInvitation(id: string): Promise<void> {
    const db = this.db()
    const user = this.requireUser(db)
    const invitation = db.invitations.find((i) => i.id === id)
    if (!invitation) throw new Error('دعوت یافت نشد.')
    invitation.revoked_at = now()
    this.audit(db, user, 'invitation.revoke', 'contract_invitation', id)
    this.save(db)
  }

  async invitationByToken(token: string): Promise<{ invitation: ContractInvitation; contract: Contract } | null> {
    const db = this.db()
    const hash = await sha256Hex(token)
    const invitation = db.invitations.find((i) => i.token_hash === hash)
    if (!invitation) return null
    const contract = db.contracts.find((c) => c.id === invitation.contract_id)
    if (!contract) return null
    return { invitation, contract }
  }

  async acceptInvitation(token: string): Promise<Contract> {
    const db = this.db()
    const user = this.requireUser(db)
    const found = await this.invitationByToken(token)
    if (!found) throw new Error('این دعوت‌نامه معتبر نیست.')
    const { invitation, contract } = found
    if (invitation.used_at) throw new Error('این دعوت‌نامه قبلاً استفاده شده است.')
    if (invitation.revoked_at) throw new Error('این دعوت‌نامه لغو شده است.')
    if (new Date(invitation.expires_at).getTime() < Date.now()) throw new Error('این دعوت‌نامه منقضی شده است.')
    if (invitation.email && invitation.email !== user.email) {
      throw new Error('این دعوت‌نامه برای ایمیل دیگری صادر شده است.')
    }
    invitation.used_at = now()
    const updatedContract: Contract = {
      ...contract,
      data: {
        ...contract.data,
        parties: {
          ...contract.data.parties,
          second: {
            ...contract.data.parties.second,
            user_id: user.id,
            name: user.full_name,
            email: user.email,
            title: contract.data.parties.second.title || 'طرف دوم',
          },
        },
      },
    }
    db.contracts = db.contracts.map((c) => (c.id === contract.id ? updatedContract : c))
    const refreshed = this.refreshContract(db, updatedContract)
    this.notify(db, contract.owner_id, 'طرف دوم دعوت را پذیرفت', `${user.full_name} به قرارداد ${contract.reference} پیوست.`, 'invitation', `/contracts/${contract.id}`)
    this.audit(db, user, 'invitation.accept', 'contract_invitation', invitation.id, { contract: contract.reference })
    this.save(db)
    return refreshed
  }

  async createChallenge(_contractId: string | null): Promise<{ challenge: string; expiresAt: string }> {
    const db = this.db()
    const user = this.requireUser(db)
    const challenge = buildChallenge()
    const expiresAt = new Date(Date.now() + CHALLENGE_TTL_MINUTES * 60000).toISOString()
    db.challenges[user.id] = { challenge, expiresAt }
    this.save(db)
    return { challenge, expiresAt }
  }

  async submitVerification(input: SubmitVerificationInput): Promise<VerificationRequest> {
    const db = this.db()
    const user = this.requireUser(db)
    if (!input.consent) throw new Error('برای ارسال، رضایت آگاهانه الزامی است.')
    const challenge = db.challenges[user.id]
    if (!challenge) throw new Error('چالش احراز هویت یافت نشد؛ صفحه را دوباره بارگذاری کنید.')
    if (new Date(challenge.expiresAt).getTime() < Date.now()) throw new Error('عبارت چالش منقضی شده است؛ عبارت جدید دریافت کنید.')

    db.seq.verification += 1
    const id = uid()
    const docPath = `${user.id}/${id}/document-front`
    const backPath = input.documentBack ? `${user.id}/${id}/document-back` : ''
    const videoPath = `${user.id}/${id}/video`
    await putBlob(docPath, input.documentFront)
    if (input.documentBack && backPath) await putBlob(backPath, input.documentBack)
    await putBlob(videoPath, input.video)

    const existing = db.verifications.find((v) => v.user_id === user.id)
    const reference = `VR-${new Date().getFullYear()}-${String(db.seq.verification).padStart(4, '0')}`
    const history = [
      ...(existing?.history ?? []),
      { status: 'under_review' as VerificationStatus, at: now(), by: null, reason: null },
    ]
    const request: VerificationRequest = {
      id: existing?.id ?? id,
      reference: existing?.reference ?? reference,
      user_id: user.id,
      user_name: user.full_name,
      user_email: user.email,
      contract_id: input.contractId,
      status: 'under_review',
      challenge: challenge.challenge,
      challenge_expires_at: challenge.expiresAt,
      document_type: input.documentType,
      documents: [
        { id: uid(), kind: input.documentType === 'passport' ? 'passport' : 'national_id_front', path: docPath, mime: input.documentFront.type, size: input.documentFront.size },
        ...(input.documentBack && backPath
          ? [{ id: uid(), kind: 'national_id_back' as const, path: backPath, mime: input.documentBack.type, size: input.documentBack.size }]
          : []),
      ],
      video: { path: videoPath, mime: input.video.type, size: input.video.size, duration_ms: input.videoDurationMs },
      submitted_at: now(),
      reviewed_at: null,
      reviewer_id: null,
      reviewer_name: null,
      decision_reason: null,
      history,
      created_at: existing?.created_at ?? now(),
    }
    db.verifications = existing
      ? db.verifications.map((v) => (v.user_id === user.id ? request : v))
      : [request, ...db.verifications]
    const identity = db.identities[user.id]
    if (identity) identity.verification_status = 'under_review'
    for (const admin of this.admins(db)) {
      this.notify(db, admin.id, 'درخواست احراز هویت جدید', `${user.full_name} مدارک و ویدیوی خود را ارسال کرد.`, 'admin', `/admin/verifications/${request.id}`)
    }
    this.notify(db, user.id, 'مدارک شما ارسال شد', `درخواست شما با کد ${request.reference} در صف بررسی قرار گرفت.`, 'verification', '/verification/status')
    for (const c of db.contracts.filter((c) => c.owner_id === user.id || c.data.parties.second.user_id === user.id)) {
      this.refreshContract(db, c)
    }
    this.audit(db, user, 'verification.submit', 'verification_request', reference)
    this.save(db)
    return request
  }

  async myVerification(): Promise<VerificationRequest | null> {
    const db = this.db()
    const id = this.sessionId()
    if (!id) return null
    return db.verifications.find((v) => v.user_id === id) ?? null
  }

  async verifications(): Promise<VerificationRequest[]> {
    const db = this.db()
    const user = this.requireUser(db)
    if (user.role === 'user') throw new Error('دسترسی مجاز نیست.')
    return [...db.verifications].sort((a, b) => (a.submitted_at ?? '') < (b.submitted_at ?? '') ? 1 : -1)
  }

  async verification(id: string): Promise<VerificationRequest | null> {
    const db = this.db()
    const user = this.requireUser(db)
    if (user.role === 'user') throw new Error('دسترسی مجاز نیست.')
    return db.verifications.find((v) => v.id === id) ?? null
  }

  async reviewVerification(id: string, decision: VerificationStatus, reason: string): Promise<void> {
    const db = this.db()
    const reviewer = this.requireUser(db)
    if (reviewer.role === 'user') throw new Error('دسترسی مجاز نیست.')
    if ((decision === 'rejected' || decision === 'resubmission_required') && reason.trim().length < 8) {
      throw new Error('برای رد یا ارسال مجدد، ثبت دلیل روشن الزامی است.')
    }
    const request = db.verifications.find((v) => v.id === id)
    if (!request) throw new Error('درخواست یافت نشد.')
    request.status = decision
    request.reviewed_at = now()
    request.reviewer_id = reviewer.id
    request.reviewer_name = reviewer.full_name
    request.decision_reason = reason || null
    request.history = [...request.history, { status: decision, at: now(), by: reviewer.full_name, reason: reason || null }]
    const identity = db.identities[request.user_id]
    if (identity) identity.verification_status = decision

    const titles: Record<string, string> = {
      approved: 'احراز هویت شما تأیید شد',
      rejected: 'احراز هویت شما رد شد',
      resubmission_required: 'نیاز به ارسال مجدد مدارک',
    }
    this.notify(db, request.user_id, titles[decision] ?? 'به‌روزرسانی وضعیت احراز هویت', reason || 'وضعیت درخواست شما تغییر کرد.', 'verification', '/verification/status')
    for (const c of db.contracts.filter((c) => c.owner_id === request.user_id || c.data.parties.second.user_id === request.user_id)) {
      this.refreshContract(db, c)
    }
    this.audit(db, reviewer, `verification.${decision}`, 'verification_request', request.reference, { reason })
    this.save(db)
  }

  async needReauthForFile(): Promise<void> {
    return
  }

  async signContract(contractId: string): Promise<{ contract: Contract; signatures: ContractSignature[] }> {
    const db = this.db()
    const user = this.requireUser(db)
    const contract = db.contracts.find((c) => c.id === contractId)
    if (!contract) throw new Error('قرارداد یافت نشد.')
    const isFirst = contract.data.parties.first.user_id === user.id
    const isSecond = contract.data.parties.second.user_id === user.id
    if (!isFirst && !isSecond) throw new Error('شما طرف این قرارداد نیستید.')
    const vm = this.verificationsMap(db)
    if (vm[user.id] !== 'approved') throw new Error('برای تأیید نهایی، احراز هویت شما باید تأیید شده باشد.')
    if (contract.status !== 'awaiting_approval' && contract.status !== 'partially_approved') {
      throw new Error('این قرارداد در وضعیت قابل تأیید نیست.')
    }
    const role: 'first' | 'second' = isFirst ? 'first' : 'second'
    if (db.signatures.some((s) => s.contract_id === contractId && s.version === contract.version && s.role === role)) {
      throw new Error('شما این نسخه را قبلاً تأیید کرده‌اید.')
    }
    const hash = await documentFingerprint(contract)
    const signature: ContractSignature = {
      contract_id: contractId,
      version: contract.version,
      user_id: user.id,
      role,
      document_hash: hash,
      consent_version: 'peymano-consent-v1',
      signed_at: now(),
      method: 'click_consent_plus_identity',
    }
    db.signatures.push(signature)
    const refreshed = this.refreshContract(db, { ...contract, document_hash: hash })
    if (refreshed.status === 'completed') {
      this.notify(db, contract.owner_id, 'قرارداد تکمیل شد', `نسخه ${refreshed.version} قرارداد ${refreshed.reference} با تأیید طرفین نهایی شد.`, 'contract', `/contracts/${refreshed.id}`)
      if (refreshed.data.parties.second.user_id) {
        this.notify(db, refreshed.data.parties.second.user_id, 'قرارداد تکمیل شد', `قرارداد ${refreshed.reference} نهایی شد و آماده دانلود است.`, 'contract', `/contracts/${refreshed.id}`)
      }
    } else {
      const other = isFirst ? refreshed.data.parties.second.user_id : refreshed.data.parties.first.user_id
      if (other) this.notify(db, other, 'طرف مقابل قرارداد را تأیید کرد', `قرارداد ${refreshed.reference} در انتظار تأیید شماست.`, 'contract', `/contracts/${refreshed.id}`)
    }
    this.audit(db, user, 'contract.sign', 'contract_signature', contractId, { version: contract.version, hash })
    this.save(db)
    return { contract: refreshed, signatures: db.signatures.filter((s) => s.contract_id === contractId) }
  }

  async signatures(contractId: string): Promise<ContractSignature[]> {
    return this.db().signatures.filter((s) => s.contract_id === contractId)
  }

  async notifications(): Promise<Notification[]> {
    const db = this.db()
    const id = this.sessionId()
    if (!id) return []
    return db.notifications.filter((n) => n.user_id === id)
  }

  async markNotificationRead(id: string): Promise<void> {
    const db = this.db()
    const notification = db.notifications.find((n) => n.id === id)
    if (notification) notification.read_at = now()
    this.save(db)
  }

  async markAllNotificationsRead(): Promise<void> {
    const db = this.db()
    const id = this.sessionId()
    db.notifications = db.notifications.map((n) => (n.user_id === id ? { ...n, read_at: n.read_at ?? now() } : n))
    this.save(db)
  }

  async adminStats(): Promise<AdminStats> {
    const db = this.db()
    return {
      users: db.users.length,
      contracts: db.contracts.length,
      pending_verifications: db.verifications.filter((v) => ['submitted', 'under_review'].includes(v.status)).length,
      approved_verifications: db.verifications.filter((v) => v.status === 'approved').length,
      rejected_verifications: db.verifications.filter((v) => ['rejected', 'resubmission_required'].includes(v.status)).length,
      awaiting_approval: db.contracts.filter((c) => ['awaiting_approval', 'partially_approved'].includes(c.status)).length,
      completed: db.contracts.filter((c) => c.status === 'completed').length,
    }
  }

  async users(): Promise<Profile[]> {
    const db = this.db()
    const user = this.requireUser(db)
    if (user.role === 'user') throw new Error('دسترسی مجاز نیست.')
    return db.users
  }

  async setUserRole(id: string, role: UserRole): Promise<void> {
    const db = this.db()
    const actor = this.requireUser(db)
    if (actor.role !== 'super_admin') throw new Error('تنها مدیر ارشد می‌تواند نقش‌ها را تغییر دهد.')
    db.users = db.users.map((u) => (u.id === id ? { ...u, role } : u))
    this.audit(db, actor, 'user.set_role', 'profile', id, { role })
    this.save(db)
  }

  async auditLogs(): Promise<AuditLog[]> {
    const db = this.db()
    const user = this.requireUser(db)
    if (user.role === 'user') throw new Error('دسترسی مجاز نیست.')
    return db.audit
  }

  async identities(): Promise<IdentityProfile[]> {
    const db = this.db()
    const user = this.requireUser(db)
    if (user.role === 'user') throw new Error('دسترسی مجاز نیست.')
    return Object.values(db.identities)
  }

  async identityOf(userId: string): Promise<IdentityProfile | null> {
    const db = this.db()
    const user = this.requireUser(db)
    if (user.role === 'user' && user.id !== userId) throw new Error('دسترسی مجاز نیست.')
    return db.identities[userId] ?? null
  }

  async fileUrl(path: string): Promise<string | null> {
    const blob = await getBlob(path)
    return blob ? URL.createObjectURL(blob) : null
  }
}
