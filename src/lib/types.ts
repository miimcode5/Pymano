// PEYMANO — shared domain types (mirror of supabase/migrations schema)

export type UUID = string

export type UserRole = 'user' | 'reviewer' | 'support_admin' | 'super_admin'

export type VerificationStatus =
  | 'not_started'
  | 'profile_incomplete'
  | 'waiting_for_submission'
  | 'submitted'
  | 'under_review'
  | 'approved'
  | 'rejected'
  | 'resubmission_required'

export type ContractStatus =
  | 'draft'
  | 'awaiting_verification'
  | 'under_review'
  | 'awaiting_second_party'
  | 'awaiting_approval'
  | 'partially_approved'
  | 'completed'
  | 'rejected'
  | 'cancelled'
  | 'expired'

export interface Profile {
  id: UUID
  email: string
  first_name: string
  last_name: string
  full_name: string
  phone: string
  city: string
  avatar_seed: string
  role: UserRole
  created_at: string
}

export interface IdentityProfile {
  user_id: UUID
  legal_name: string
  national_id: string
  birth_date: string
  phone: string
  address: string
  postal_code: string
  consent_version: string
  consent_at: string | null
  verification_status: VerificationStatus
}

export interface ContractTemplate {
  id: UUID
  slug: string
  title: string
  description: string
  category: string
  icon: string
  sort: number
  enabled: boolean
  default_clauses: string[]
}

export interface Clause {
  slug: string
  title: string
  body: string
  enabled: boolean
}

export interface PartyInfo {
  role: 'first' | 'second'
  name: string
  email: string
  phone: string
  user_id: UUID | null
  title: string
}

export interface Installment {
  label: string
  amount: number
  due: string
}

export interface ContractData {
  template_slug: string
  project: {
    title: string
    description: string
    scope: string
    deliverables: string
    revisions: string
    start_date: string
    deadline: string
    notes: string
  }
  financial: {
    amount: number
    currency: 'IRT' | 'IRR'
    deposit: number
    installments: Installment[]
    method: string
    terms: string
    extra: number
  }
  clauses: Clause[]
  parties: {
    first: PartyInfo
    second: PartyInfo
  }
}

export interface Contract {
  id: UUID
  reference: string
  owner_id: UUID
  template_slug: string
  title: string
  status: ContractStatus
  version: number
  data: ContractData
  created_at: string
  updated_at: string
  completed_at: string | null
  document_hash: string | null
}

export interface ContractInvitation {
  id: UUID
  contract_id: UUID
  token: string
  token_hash: string
  email: string
  expires_at: string
  used_at: string | null
  revoked_at: string | null
  created_at: string
}

export interface VerificationDocument {
  id: UUID
  kind: 'national_id_front' | 'national_id_back' | 'passport'
  path: string
  mime: string
  size: number
}

export interface VerificationVideo {
  path: string
  mime: string
  size: number
  duration_ms: number
}

export interface VerificationEvent {
  status: VerificationStatus
  at: string
  by: string | null
  reason: string | null
}

export interface VerificationRequest {
  id: UUID
  reference: string
  user_id: UUID
  user_name: string
  user_email: string
  contract_id: UUID | null
  status: VerificationStatus
  challenge: string
  challenge_expires_at: string
  document_type: 'national_id' | 'passport'
  documents: VerificationDocument[]
  video: VerificationVideo | null
  submitted_at: string | null
  reviewed_at: string | null
  reviewer_id: UUID | null
  reviewer_name: string | null
  decision_reason: string | null
  history: VerificationEvent[]
  created_at: string
}

export interface ContractSignature {
  contract_id: UUID
  version: number
  user_id: UUID
  role: 'first' | 'second'
  document_hash: string
  consent_version: string
  signed_at: string
  method: 'click_consent_plus_identity'
}

export interface Notification {
  id: UUID
  user_id: UUID
  title: string
  body: string
  category: 'verification' | 'contract' | 'invitation' | 'system' | 'admin'
  related_path: string | null
  read_at: string | null
  created_at: string
}

export interface AuditLog {
  id: UUID
  actor_id: UUID | null
  actor_name: string
  action: string
  entity: string
  entity_id: string | null
  meta: Record<string, unknown>
  created_at: string
}

export interface AdminStats {
  users: number
  contracts: number
  pending_verifications: number
  approved_verifications: number
  rejected_verifications: number
  awaiting_approval: number
  completed: number
}

export interface SessionUser {
  profile: Profile
  identity: IdentityProfile | null
  verification: VerificationRequest | null
}
