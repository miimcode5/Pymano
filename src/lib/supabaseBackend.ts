import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { SUPABASE_ANON_KEY, SUPABASE_URL } from './config'
import type { Backend, IdentityInput, SignUpInput, SubmitVerificationInput } from './backend'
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

/* ------------------------------------------------------------------------- *
 * Supabase backend — PostgreSQL + Auth + private Storage + RLS.
 * Privileged mutations (verification decisions, signing, invitations) run in
 * Edge Functions so the browser can never forge a decision or timestamp.
 * ------------------------------------------------------------------------- */

type Row = Record<string, unknown>

// The client is created lazily. A module-scope createClient() both crashed the
// published build when no credentials were present and opened a Realtime socket
// during tests (Node < 22 has no WebSocket), so nothing is constructed until a
// caller actually needs the network.
const CONFIGURED = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY)
let cached: SupabaseClient | null = null

export function getSupabase(): SupabaseClient {
  if (!CONFIGURED) {
    throw new Error('حالت نمایشی: Supabase پیکربندی نشده است. set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY')
  }
  cached ??= createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
  })
  return cached
}

/** Proxy that resolves the real client on first property access. */
export const supabase: SupabaseClient = new Proxy({} as SupabaseClient, {
  get(_target, property) {
    const client = getSupabase()
    const value: unknown = Reflect.get(client, property)
    return typeof value === 'function' ? (value as (...args: unknown[]) => unknown).bind(client) : value
  },
})

function mapProfile(row: Row): Profile {
  return {
    id: row.id as string,
    email: (row.email as string) ?? '',
    first_name: (row.first_name as string) ?? '',
    last_name: (row.last_name as string) ?? '',
    full_name: (row.full_name as string) ?? '',
    phone: (row.phone as string) ?? '',
    city: (row.city as string) ?? '',
    avatar_seed: (row.avatar_seed as string) ?? (row.id as string),
    role: (row.role as UserRole) ?? 'user',
    created_at: row.created_at as string,
  }
}

function mapContract(row: Row): Contract {
  return {
    id: row.id as string,
    reference: row.reference as string,
    owner_id: row.owner_id as string,
    template_slug: row.template_slug as string,
    title: row.title as string,
    status: row.status as Contract['status'],
    version: (row.version as number) ?? 1,
    data: row.data as ContractData,
    created_at: row.created_at as string,
    updated_at: row.updated_at as string,
    completed_at: (row.completed_at as string) ?? null,
    document_hash: (row.document_hash as string) ?? null,
  }
}

function mapVerification(row: Row): VerificationRequest {
  const docs = (row.verification_documents as Row[]) ?? []
  const videos = (row.verification_videos as Row[]) ?? []
  const video = videos[0]
  return {
    id: row.id as string,
    reference: row.reference as string,
    user_id: row.user_id as string,
    user_name: (row.user_name as string) ?? '',
    user_email: (row.user_email as string) ?? '',
    contract_id: (row.contract_id as string) ?? null,
    status: row.status as VerificationStatus,
    challenge: (row.challenge as string) ?? '',
    challenge_expires_at: (row.challenge_expires_at as string) ?? '',
    document_type: (row.document_type as 'national_id' | 'passport') ?? 'national_id',
    documents: docs.map((d) => ({
      id: d.id as string,
      kind: d.kind as VerificationRequest['documents'][number]['kind'],
      path: d.storage_path as string,
      mime: (d.mime as string) ?? 'image/jpeg',
      size: (d.size as number) ?? 0,
    })),
    video: video
      ? {
          path: video.storage_path as string,
          mime: (video.mime as string) ?? 'video/webm',
          size: (video.size as number) ?? 0,
          duration_ms: (video.duration_ms as number) ?? 0,
        }
      : null,
    submitted_at: (row.submitted_at as string) ?? null,
    reviewed_at: (row.reviewed_at as string) ?? null,
    reviewer_id: (row.reviewer_id as string) ?? null,
    reviewer_name: (row.reviewer_name as string) ?? null,
    decision_reason: (row.decision_reason as string) ?? null,
    history: ((row.history as VerificationRequest['history']) ?? []),
    created_at: row.created_at as string,
  }
}

export class SupabaseBackend implements Backend {
  mode = 'supabase' as const

  private async uid(): Promise<string> {
    const { data } = await supabase.auth.getUser()
    if (!data.user) throw new Error('برای ادامه باید وارد حساب کاربری شوید.')
    return data.user.id
  }

  private async profileOf(userId: string): Promise<Profile> {
    const { data, error } = await supabase.from('profiles').select('*').eq('id', userId).single()
    if (error) throw new Error(error.message)
    return mapProfile(data as Row)
  }

  async signUp(input: SignUpInput): Promise<{ needsEmailConfirmation: boolean }> {
    const parts = input.fullName.trim().split(/\s+/)
    const { data, error } = await supabase.auth.signUp({
      email: input.email.trim().toLowerCase(),
      password: input.password,
      options: {
        data: {
          full_name: input.fullName.trim(),
          first_name: parts[0] ?? '',
          last_name: parts.slice(1).join(' '),
          phone: input.phone ?? '',
        },
        emailRedirectTo: `${window.location.origin}${import.meta.env.BASE_URL}auth/login`,
      },
    })
    if (error) throw new Error(error.message)
    return { needsEmailConfirmation: !data.session }
  }

  async signIn(input: { email: string; password: string }): Promise<SessionUser> {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: input.email.trim().toLowerCase(),
      password: input.password,
    })
    if (error) throw new Error(error.message)
    const user = await this.currentUser()
    if (!user) throw new Error('حساب کاربری یافت نشد.')
    void data
    return user
  }

  async signOut(): Promise<void> {
    await supabase.auth.signOut()
  }

  async currentUser(): Promise<SessionUser | null> {
    const { data } = await supabase.auth.getUser()
    if (!data.user) return null
    const profile = await this.profileOf(data.user.id)
    const { data: identity } = await supabase.from('identity_profiles').select('*').eq('user_id', data.user.id).maybeSingle()
    const verification = await this.myVerification()
    return {
      profile,
      identity: (identity as IdentityProfile | null) ?? null,
      verification,
    }
  }

  async sendPasswordReset(email: string): Promise<void> {
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
      redirectTo: `${window.location.origin}${import.meta.env.BASE_URL}auth/login`,
    })
    if (error) throw new Error(error.message)
  }

  async updateProfile(patch: Partial<Pick<Profile, 'first_name' | 'last_name' | 'phone' | 'city' | 'avatar_seed'>>): Promise<void> {
    const id = await this.uid()
    const payload: Row = { ...patch }
    if (patch.first_name !== undefined || patch.last_name !== undefined) {
      const current = await this.profileOf(id)
      payload.full_name = `${patch.first_name ?? current.first_name} ${patch.last_name ?? current.last_name}`.trim()
    }
    const { error } = await supabase.from('profiles').update(payload).eq('id', id)
    if (error) throw new Error(error.message)
  }

  async saveIdentity(input: IdentityInput): Promise<void> {
    const id = await this.uid()
    const { error } = await supabase
      .from('identity_profiles')
      .upsert({
        user_id: id,
        legal_name: input.legalName,
        national_id: input.nationalId,
        birth_date: input.birthDate,
        phone: input.phone,
        address: input.address,
        postal_code: input.postalCode,
        consent_version: input.consentVersion,
        consent_at: new Date().toISOString(),
        verification_status: 'waiting_for_submission',
      }, { onConflict: 'user_id' })
    if (error) throw new Error(error.message)
  }

  async templates(): Promise<ContractTemplate[]> {
    const { data, error } = await supabase
      .from('contract_templates')
      .select('*')
      .eq('enabled', true)
      .order('sort', { ascending: true })
    if (error) throw new Error(error.message)
    return (data ?? []).map((row) => {
      const r = row as Row
      return {
        id: r.id as string,
        slug: r.slug as string,
        title: r.title as string,
        description: (r.description as string) ?? '',
        category: (r.category as string) ?? '',
        icon: (r.icon as string) ?? 'FileText',
        sort: (r.sort as number) ?? 0,
        enabled: Boolean(r.enabled),
        default_clauses: (r.default_clauses as string[]) ?? [],
      }
    })
  }

  async saveTemplate(input: { slug: string; title?: string; description?: string; enabled?: boolean }): Promise<void> {
    const payload: Row = {}
    if (input.title !== undefined) payload.title = input.title
    if (input.description !== undefined) payload.description = input.description
    if (input.enabled !== undefined) payload.enabled = input.enabled
    const { error } = await supabase.from('contract_templates').update(payload).eq('slug', input.slug)
    if (error) throw new Error(error.message)
  }

  async contracts(): Promise<Contract[]> {
    const { data, error } = await supabase.from('contracts').select('*').order('updated_at', { ascending: false })
    if (error) throw new Error(error.message)
    return (data ?? []).map((r) => mapContract(r as Row))
  }

  async allContracts(): Promise<Contract[]> {
    const { data, error } = await supabase.from('contracts').select('*').order('updated_at', { ascending: false })
    if (error) throw new Error(error.message)
    return (data ?? []).map((r) => mapContract(r as Row))
  }

  async contract(id: string): Promise<Contract | null> {
    const { data, error } = await supabase.from('contracts').select('*').eq('id', id).maybeSingle()
    if (error) throw new Error(error.message)
    return data ? mapContract(data as Row) : null
  }

  async createContract(input: { templateSlug: string; title: string; data: ContractData }): Promise<Contract> {
    const id = await this.uid()
    const { data, error } = await supabase.rpc('create_contract', {
      p_template_slug: input.templateSlug,
      p_title: input.title,
      p_data: input.data,
    })
    if (error) throw new Error(error.message)
    void id
    return mapContract(data as Row)
  }

  async updateContract(id: string, patch: { data?: ContractData; title?: string; status?: Contract['status'] }): Promise<Contract> {
    const payload: Row = { updated_at: new Date().toISOString() }
    if (patch.data) payload.data = patch.data
    if (patch.title) payload.title = patch.title
    if (patch.status) payload.status = patch.status
    const { data, error } = await supabase.from('contracts').update(payload).eq('id', id).select('*').single()
    if (error) throw new Error(error.message)
    if (patch.status) {
      await supabase.rpc('refresh_contract_status', { p_contract_id: id })
      const fresh = await this.contract(id)
      if (fresh) return fresh
    }
    return mapContract(data as Row)
  }

  async deleteContract(id: string): Promise<void> {
    const { error } = await supabase.from('contracts').delete().eq('id', id).eq('status', 'draft')
    if (error) throw new Error(error.message)
  }

  async createInvitation(contractId: string, email: string): Promise<ContractInvitation> {
    const { data, error } = await supabase.functions.invoke('create-invitation', {
      body: { contract_id: contractId, email },
    })
    if (error) throw new Error(error.message)
    return (data as { invitation: ContractInvitation }).invitation
  }

  async invitations(contractId: string): Promise<ContractInvitation[]> {
    const { data, error } = await supabase
      .from('contract_invitations')
      .select('id, contract_id, email, expires_at, used_at, revoked_at, created_at')
      .eq('contract_id', contractId)
      .order('created_at', { ascending: false })
    if (error) throw new Error(error.message)
    return (data ?? []).map((r) => ({
      ...(r as unknown as ContractInvitation),
      token: '',
      token_hash: '',
    }))
  }

  async revokeInvitation(id: string): Promise<void> {
    const { error } = await supabase
      .from('contract_invitations')
      .update({ revoked_at: new Date().toISOString() })
      .eq('id', id)
    if (error) throw new Error(error.message)
  }

  async invitationByToken(token: string): Promise<{ invitation: ContractInvitation; contract: Contract } | null> {
    const { data, error } = await supabase.rpc('resolve_invitation', { p_token: token })
    if (error) throw new Error(error.message)
    if (!data) return null
    const payload = data as { invitation: Row; contract: Row }
    return {
      invitation: { ...(payload.invitation as unknown as ContractInvitation), token, token_hash: '' },
      contract: mapContract(payload.contract),
    }
  }

  async acceptInvitation(token: string): Promise<Contract> {
    const { data, error } = await supabase.rpc('accept_invitation', { p_token: token })
    if (error) throw new Error(error.message)
    return mapContract(data as Row)
  }

  async createChallenge(_contractId: string | null): Promise<{ challenge: string; expiresAt: string }> {
    const { data, error } = await supabase.rpc('create_verification_challenge')
    if (error) throw new Error(error.message)
    const row = data as { challenge: string; expires_at: string }
    return { challenge: row.challenge, expiresAt: row.expires_at }
  }

  async submitVerification(input: SubmitVerificationInput): Promise<VerificationRequest> {
    const userId = await this.uid()
    const batch = crypto.randomUUID()
    const upload = async (name: string, blob: Blob) => {
      const path = `${userId}/${batch}/${name}`
      const { error } = await supabase.storage.from('identity-documents').upload(path, blob, {
        contentType: blob.type,
        upsert: false,
      })
      if (error) throw new Error(error.message)
      return path
    }
    const videoPath = `${userId}/${batch}/video`
    const { error: videoError } = await supabase.storage.from('verification-videos').upload(videoPath, input.video, {
      contentType: input.video.type,
      upsert: false,
    })
    if (videoError) throw new Error(videoError.message)

    const frontPath = await upload('document-front', input.documentFront)
    const backPath = input.documentBack ? await upload('document-back', input.documentBack) : null

    const { data, error } = await supabase.functions.invoke('submit-verification', {
      body: {
        contract_id: input.contractId,
        document_type: input.documentType,
        document_front_path: frontPath,
        document_back_path: backPath,
        video_path: videoPath,
        video_mime: input.video.type,
        video_size: input.video.size,
        video_duration_ms: input.videoDurationMs,
        challenge: input.challenge,
        challenge_expires_at: input.challengeExpiresAt,
        consent: input.consent,
      },
    })
    if (error) throw new Error(error.message)
    return (data as { request: VerificationRequest }).request
  }

  async myVerification(): Promise<VerificationRequest | null> {
    const { data: user } = await supabase.auth.getUser()
    if (!user.user) return null
    const { data, error } = await supabase
      .from('verification_requests')
      .select('*, verification_documents(*), verification_videos(*)')
      .eq('user_id', user.user.id)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle()
    if (error) return null
    return data ? mapVerification(data as Row) : null
  }

  async verifications(): Promise<VerificationRequest[]> {
    const { data, error } = await supabase
      .from('verification_requests')
      .select('*, verification_documents(*), verification_videos(*)')
      .order('submitted_at', { ascending: false })
    if (error) throw new Error(error.message)
    return (data ?? []).map((r) => mapVerification(r as Row))
  }

  async verification(id: string): Promise<VerificationRequest | null> {
    const { data, error } = await supabase
      .from('verification_requests')
      .select('*, verification_documents(*), verification_videos(*)')
      .eq('id', id)
      .maybeSingle()
    if (error) throw new Error(error.message)
    return data ? mapVerification(data as Row) : null
  }

  async reviewVerification(id: string, decision: VerificationStatus, reason: string): Promise<void> {
    const { error } = await supabase.functions.invoke('review-verification', {
      body: { request_id: id, decision, reason },
    })
    if (error) throw new Error(error.message)
  }

  async needReauthForFile(): Promise<void> {
    await supabase.realtime.setAuth()
  }

  async signContract(contractId: string): Promise<{ contract: Contract; signatures: ContractSignature[] }> {
    const { data, error } = await supabase.functions.invoke('sign-contract', {
      body: { contract_id: contractId },
    })
    if (error) throw new Error(error.message)
    const payload = data as { contract: Row; signatures: ContractSignature[] }
    return { contract: mapContract(payload.contract), signatures: payload.signatures }
  }

  async signatures(contractId: string): Promise<ContractSignature[]> {
    const { data, error } = await supabase.from('contract_signatures').select('*').eq('contract_id', contractId)
    if (error) throw new Error(error.message)
    return (data ?? []) as unknown as ContractSignature[]
  }

  async notifications(): Promise<Notification[]> {
    const { data, error } = await supabase
      .from('notifications')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(100)
    if (error) throw new Error(error.message)
    return (data ?? []) as unknown as Notification[]
  }

  async markNotificationRead(id: string): Promise<void> {
    await supabase.from('notifications').update({ read_at: new Date().toISOString() }).eq('id', id)
  }

  async markAllNotificationsRead(): Promise<void> {
    const userId = await this.uid()
    await supabase
      .from('notifications')
      .update({ read_at: new Date().toISOString() })
      .eq('user_id', userId)
      .is('read_at', null)
  }

  async adminStats(): Promise<AdminStats> {
    const { data, error } = await supabase.rpc('admin_stats')
    if (error) throw new Error(error.message)
    return data as AdminStats
  }

  async users(): Promise<Profile[]> {
    const { data, error } = await supabase.from('profiles').select('*').order('created_at', { ascending: false })
    if (error) throw new Error(error.message)
    return (data ?? []).map((r) => mapProfile(r as Row))
  }

  async setUserRole(id: string, role: UserRole): Promise<void> {
    const { error } = await supabase.rpc('set_user_role', { p_user_id: id, p_role: role })
    if (error) throw new Error(error.message)
  }

  async auditLogs(): Promise<AuditLog[]> {
    const { data, error } = await supabase.from('audit_logs').select('*').order('created_at', { ascending: false }).limit(300)
    if (error) throw new Error(error.message)
    return (data ?? []) as unknown as AuditLog[]
  }

  async identities(): Promise<IdentityProfile[]> {
    const { data, error } = await supabase.from('identity_profiles').select('*')
    if (error) throw new Error(error.message)
    return (data ?? []) as unknown as IdentityProfile[]
  }

  async identityOf(userId: string): Promise<IdentityProfile | null> {
    const { data } = await supabase.from('identity_profiles').select('*').eq('user_id', userId).maybeSingle()
    return (data as IdentityProfile | null) ?? null
  }

  async fileUrl(path: string): Promise<string | null> {
    const buckets = ['identity-documents', 'verification-videos', 'finalized-contracts']
    for (const bucket of buckets) {
      const { data, error } = await supabase.storage.from(bucket).createSignedUrl(path, 60 * 10)
      if (!error && data?.signedUrl) return data.signedUrl
    }
    return null
  }
}
