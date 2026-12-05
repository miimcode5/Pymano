export type UserRole = 'user' | 'reviewer' | 'support_admin' | 'super_admin';

export interface UserProfile {
  id: string;
  email: string;
  full_name: string;
  avatar_seed: string;
  role: UserRole;
  created_at: string;
}

export interface IdentityProfile {
  first_name: string;
  last_name: string;
  legal_name: string;
  national_id: string;
  phone: string;
  address?: string;
  birth_date?: string;
  is_verified: boolean;
  verified_at?: string;
}

export type ContractStatus = 
  | 'draft'
  | 'waiting_for_identity_verification'
  | 'under_administrator_review'
  | 'waiting_for_second_party'
  | 'waiting_for_final_approval'
  | 'partially_approved'
  | 'completed'
  | 'rejected'
  | 'cancelled';

export interface ContractClause {
  id: string;
  number: string;
  title: string;
  content: string;
  is_active: boolean;
  is_custom?: boolean;
}

export interface PartyInfo {
  name: string;
  national_id: string;
  phone: string;
  address?: string;
  role_title: string;
  is_verified: boolean;
  has_signed: boolean;
  signed_at?: string;
}

export interface ContractParties {
  first_party: PartyInfo;
  second_party: PartyInfo;
}

export interface ProjectInfo {
  title: string;
  scope_of_work: string;
  deliverables: string[];
  start_date: string;
  delivery_days: number;
  revision_stages: number;
  additional_notes?: string;
}

export interface FinancialTerms {
  total_amount: number;
  schedule_type: '50_50' | '30_30_40' | '100_upfront' | '100_delivery' | 'custom';
  schedule_description: string;
  initial_payment_percent: number;
  currency: string;
}

export interface LegalRights {
  ip_transfer_type: 'full_after_settlement' | 'limited' | 'without_transfer';
  portfolio_permission: 'allowed' | 'after_publish' | 'not_allowed';
  dispute_resolution: 'arbitration_guild' | 'arbitration_council' | 'direct_court';
}

export interface SignatureRecord {
  signer_id: string;
  signer_name: string;
  party_role: 'party_one' | 'party_two';
  signature_hash: string;
  consent_statement: string;
  signed_at: string;
  document_hash: string;
}

export interface ContractData {
  id: string;
  reference_no: string;
  template_slug: string;
  template_title: string;
  title: string;
  status: ContractStatus;
  parties: ContractParties;
  project: ProjectInfo;
  financial: FinancialTerms;
  rights: LegalRights;
  clauses: ContractClause[];
  created_at: string;
  updated_at: string;
  version: number;
  document_hash?: string;
  first_party_signature?: SignatureRecord;
  second_party_signature?: SignatureRecord;
  invitation_token?: string;
  invitation_status?: 'active' | 'accepted' | 'expired';
}

export interface ContractTemplate {
  id: string;
  slug: string;
  title: string;
  category: string;
  description: string;
  icon: string;
  is_active: boolean;
  default_clauses: Omit<ContractClause, 'id'>[];
}

export interface VerificationRequest {
  id: string;
  reference_id: string;
  user_id: string;
  user_name: string;
  user_email: string;
  contract_id?: string;
  contract_title?: string;
  status: 'not_started' | 'submitted' | 'under_review' | 'approved' | 'rejected' | 'resubmission_required';
  document_front_url?: string;
  document_back_url?: string;
  video_url?: string;
  challenge_phrase: string;
  created_at: string;
  reviewed_at?: string;
  reviewer_name?: string;
  reviewer_notes?: string;
  rejection_reason?: string;
}

export interface NotificationItem {
  id: string;
  user_id: string;
  title: string;
  message: string;
  category: 'verification' | 'contract' | 'invitation' | 'system';
  related_id?: string;
  is_read: boolean;
  isRead?: boolean;
  created_at: string;
}
