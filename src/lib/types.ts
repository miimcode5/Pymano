export type VerificationStatus =
  | 'not_started'
  | 'profile_incomplete'
  | 'waiting_for_submission'
  | 'submitted'
  | 'under_review'
  | 'approved'
  | 'rejected'
  | 'resubmission_required';

export type ContractStatus =
  | 'draft'
  | 'in_review'
  | 'awaiting_second_party'
  | 'awaiting_signature'
  | 'completed'
  | 'cancelled';

export type PartyRole = 'first_party' | 'second_party';
export type AdminRole = 'super_admin' | 'verification_reviewer' | 'support_admin';

export interface Profile {
  id: string;
  email: string;
  first_name: string | null;
  last_name: string | null;
  phone: string | null;
  phone_verified_at?: string | null;
  login_phone?: string | null;
  city: string | null;
  avatar_seed: string;
  avatar_config: { palette: number; accessories: number; eyes: number; mouth: number } | null;
  onboarding_completed: boolean;
  identity_status: VerificationStatus;
  created_at: string;
  updated_at: string;
}

export interface IdentityProfile {
  user_id: string;
  legal_first_name: string;
  legal_last_name: string;
  father_name: string | null;
  birth_date: string | null;
  national_id: string | null;
  id_type: 'national_id' | 'passport' | 'other';
  id_number: string | null;
  address: string | null;
  postal_code: string | null;
  phone: string | null;
  consent_version: string | null;
  consent_at: string | null;
  updated_at: string;
}

export interface VerificationRequest {
  id: string;
  user_id: string;
  status: VerificationStatus;
  reference_code: string;
  submitted_at: string | null;
  reviewed_at: string | null;
  reviewer_id: string | null;
  decision_reason: string | null;
  resubmission_count: number;
  created_at: string;
  updated_at: string;
}

export interface ContractTemplate {
  id: string;
  slug: string;
  title: string;
  description: string;
  category: string;
  icon: string;
  is_active: boolean;
  sort_order: number;
}

export interface Contract {
  id: string;
  reference_code: string;
  title: string;
  template_id: string | null;
  created_by: string;
  status: ContractStatus;
  currency: string;
  amount: number | null;
  current_version: number;
  created_at: string;
  updated_at: string;
  submitted_at: string | null;
  completed_at: string | null;
  contract_templates?: { title: string; slug: string; icon: string } | null;
}

export interface ContractParty {
  id: string;
  contract_id: string;
  user_id: string | null;
  role: PartyRole;
  full_name: string;
  email: string | null;
  phone: string | null;
  organization: string | null;
  joined_at: string | null;
  created_at: string;
}

export interface ContractVersion {
  id: string;
  contract_id: string;
  version: number;
  payload: ContractPayload;
  sha256: string | null;
  is_locked: boolean;
  created_at: string;
  created_by: string;
}

export interface ContractSignature {
  id: string;
  contract_id: string;
  contract_version_id: string;
  contract_version: number;
  signer_id: string;
  party_role: PartyRole;
  document_hash: string;
  consent_version: string;
  declared_name?: string | null;
  declaration_text?: string | null;
  declaration_version?: string | null;
  auth_context: Record<string, unknown> | null;
  signed_at: string;
}

export interface ContractInvitation {
  id: string;
  contract_id: string;
  party_role: PartyRole;
  email: string | null;
  expires_at: string;
  used_at: string | null;
  revoked_at: string | null;
  created_at: string;
}

export interface Notification {
  id: string;
  user_id: string;
  type: string;
  title: string;
  body: string | null;
  link: string | null;
  severity: 'info' | 'success' | 'warning' | 'error';
  read_at: string | null;
  created_at: string;
}

export interface ContractEvent {
  id: string;
  contract_id: string;
  actor_id: string | null;
  event_type: string;
  message: string;
  metadata: Record<string, unknown> | null;
  created_at: string;
}

export type AdminRoleRow = {
  user_id: string;
  role: AdminRole;
  granted_at: string;
};

export interface ContractPayload {
  template_slug?: string;
  title?: string;
  description?: string;
  scope?: string;
  deliverables?: string[];
  revisions?: string;
  start_date?: string;
  deadline?: string;
  extra_requirements?: string;
  financial?: {
    amount?: string;
    currency?: string;
    deposit?: string;
    installments?: { title: string; amount: string; due: string }[];
    payment_deadline?: string;
    payment_terms?: string;
    extra_costs?: string;
  };
  clauses?: { key: string; title: string; body: string }[];
  parties?: {
    first?: { full_name?: string; role_title?: string; email?: string; phone?: string };
    second?: { full_name?: string; role_title?: string; email?: string; phone?: string };
  };
  notes?: string;
}
