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

export interface Credentials {
  email: string
  password: string
}

export interface SignUpInput extends Credentials {
  fullName: string
  phone?: string
}

export interface IdentityInput {
  legalName: string
  nationalId: string
  birthDate: string
  phone: string
  address: string
  postalCode: string
  consentVersion: string
}

export interface SubmitVerificationInput {
  contractId: string | null
  documentType: 'national_id' | 'passport'
  documentFront: Blob
  documentBack: Blob | null
  video: Blob
  videoDurationMs: number
  challenge: string
  challengeExpiresAt: string
  consent: boolean
}

export interface Notice {
  mode: 'supabase' | 'demo'
  message?: string
}

/**
 * Single application-facing data contract. Two implementations exist:
 *  - SupabaseBackend: PostgreSQL + Auth + Storage + RLS (production)
 *  - DemoBackend: browser-local persistence, used only when no Supabase
 *    credentials are configured, so the published build remains explorable.
 */
export interface Backend {
  mode: 'supabase' | 'demo'
  signUp(input: SignUpInput): Promise<{ needsEmailConfirmation: boolean }>
  signIn(input: Credentials): Promise<SessionUser>
  signOut(): Promise<void>
  currentUser(): Promise<SessionUser | null>
  sendPasswordReset(email: string): Promise<void>
  updateProfile(patch: Partial<Pick<Profile, 'first_name' | 'last_name' | 'phone' | 'city' | 'avatar_seed'>>): Promise<void>
  saveIdentity(input: IdentityInput): Promise<void>
  templates(): Promise<ContractTemplate[]>
  saveTemplate(input: { slug: string; title?: string; description?: string; enabled?: boolean }): Promise<void>
  contracts(): Promise<Contract[]>
  allContracts(): Promise<Contract[]>
  contract(id: string): Promise<Contract | null>
  createContract(input: { templateSlug: string; title: string; data: ContractData }): Promise<Contract>
  updateContract(id: string, patch: { data?: ContractData; title?: string; status?: Contract['status'] }): Promise<Contract>
  deleteContract(id: string): Promise<void>
  createInvitation(contractId: string, email: string): Promise<ContractInvitation>
  invitations(contractId: string): Promise<ContractInvitation[]>
  revokeInvitation(id: string): Promise<void>
  invitationByToken(token: string): Promise<{ invitation: ContractInvitation; contract: Contract } | null>
  acceptInvitation(token: string): Promise<Contract>
  createChallenge(contractId: string | null): Promise<{ challenge: string; expiresAt: string }>
  submitVerification(input: SubmitVerificationInput): Promise<VerificationRequest>
  myVerification(): Promise<VerificationRequest | null>
  verifications(): Promise<VerificationRequest[]>
  verification(id: string): Promise<VerificationRequest | null>
  reviewVerification(id: string, decision: VerificationStatus, reason: string): Promise<void>
  needReauthForFile(): Promise<void>
  signContract(contractId: string): Promise<{ contract: Contract; signatures: ContractSignature[] }>
  signatures(contractId: string): Promise<ContractSignature[]>
  notifications(): Promise<Notification[]>
  markNotificationRead(id: string): Promise<void>
  markAllNotificationsRead(): Promise<void>
  adminStats(): Promise<AdminStats>
  users(): Promise<Profile[]>
  setUserRole(id: string, role: UserRole): Promise<void>
  auditLogs(): Promise<AuditLog[]>
  identities(): Promise<IdentityProfile[]>
  fileUrl(path: string): Promise<string | null>
  identityOf(userId: string): Promise<IdentityProfile | null>
}
