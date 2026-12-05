import { supabase } from './supabase';
import type {
  Contract,
  ContractEvent,
  ContractInvitation,
  ContractParty,
  ContractPayload,
  ContractSignature,
  ContractTemplate,
  ContractVersion,
  IdentityProfile,
  Profile,
  VerificationRequest,
} from './types';

/** Thin, typed data-access layer. All authorization lives in Postgres (RLS + RPCs). */

async function unwrap<T>(promise: PromiseLike<{ data: T | null; error: { message: string } | null }>): Promise<T> {
  const { data, error } = await promise;
  if (error) throw new Error(error.message);
  return data as T;
}

/* ------------------------------- profiles ------------------------------- */
export async function getProfile(userId: string): Promise<Profile | null> {
  return unwrap(supabase.from('profiles').select('*').eq('id', userId).maybeSingle());
}

export async function updateProfile(userId: string, patch: Partial<Profile>): Promise<void> {
  const { error } = await supabase.from('profiles').update(patch).eq('id', userId);
  if (error) throw new Error(error.message);
}

export async function getIdentity(userId: string): Promise<IdentityProfile | null> {
  return unwrap(supabase.from('identity_profiles').select('*').eq('user_id', userId).maybeSingle());
}

export async function upsertIdentity(userId: string, patch: Partial<IdentityProfile>): Promise<void> {
  const { error } = await supabase.from('identity_profiles').upsert({ user_id: userId, ...patch }, { onConflict: 'user_id' });
  if (error) throw new Error(error.message);
}

/* ------------------------------ verification ----------------------------- */
export async function startVerification(): Promise<VerificationRequest> {
  const { data, error } = await supabase.rpc('verification_start');
  if (error) throw new Error(error.message);
  return data as VerificationRequest;
}

export async function newChallenge(requestId: string): Promise<{ id: string; phrase: string; expires_at: string }> {
  const { data, error } = await supabase.rpc('verification_new_challenge', { p_request_id: requestId });
  if (error) throw new Error(error.message);
  return data as { id: string; phrase: string; expires_at: string };
}

export async function submitVerification(input: {
  requestId: string;
  challengeId: string;
  documents: { kind: string; path: string; mime: string; size: number; hash?: string }[];
  video: { path: string; mime: string; size: number; duration: number };
}): Promise<{ reference_code: string; status: string }> {
  const { data, error } = await supabase.rpc('verification_submit', {
    p_request_id: input.requestId,
    p_challenge_id: input.challengeId,
    p_documents: input.documents,
    p_video: input.video,
  });
  if (error) throw new Error(error.message);
  return data as { reference_code: string; status: string };
}

export async function listVerificationDocuments(requestId: string) {
  const { data, error } = await supabase.from('verification_documents').select('*').eq('request_id', requestId);
  if (error) throw new Error(error.message);
  return data ?? [];
}

/* ------------------------------- templates ------------------------------ */
export async function listTemplates(): Promise<ContractTemplate[]> {
  const { data, error } = await supabase
    .from('contract_templates')
    .select('*')
    .eq('is_active', true)
    .order('sort_order', { ascending: true });
  if (error) throw new Error(error.message);
  return (data as ContractTemplate[]) ?? [];
}

export async function listTemplateClauses(templateId: string) {
  const { data } = await supabase
    .from('contract_template_versions')
    .select('*')
    .eq('template_id', templateId)
    .eq('is_current', true)
    .maybeSingle();
  return data;
}

/* ------------------------------- contracts ------------------------------ */
export async function createContract(templateId: string | null): Promise<{ contract_id: string; version_id: string; version: number }> {
  const { data, error } = await supabase.rpc('contract_create', { p_template_id: templateId });
  if (error) throw new Error(error.message);
  return data as { contract_id: string; version_id: string; version: number };
}

export async function saveDraft(contractId: string, payload: ContractPayload, title: string, amount: number | null): Promise<{ version: number; saved_at: string }> {
  const { data, error } = await supabase.rpc('contract_save_draft', {
    p_contract_id: contractId,
    p_payload: payload,
    p_title: title,
    p_amount: amount,
  });
  if (error) throw new Error(error.message);
  return data as { version: number; saved_at: string };
}

export async function submitContract(contractId: string): Promise<{ status: string }> {
  const { data, error } = await supabase.rpc('contract_submit', { p_contract_id: contractId });
  if (error) throw new Error(error.message);
  return data as { status: string };
}

export async function listContracts(): Promise<Contract[]> {
  const { data, error } = await supabase
    .from('contracts')
    .select('*, contract_templates(title, slug, icon)')
    .order('updated_at', { ascending: false });
  if (error) throw new Error(error.message);
  return (data as unknown as Contract[]) ?? [];
}

export async function getContract(id: string): Promise<Contract | null> {
  return unwrap(
    supabase.from('contracts').select('*, contract_templates(title, slug, icon)').eq('id', id).maybeSingle(),
  ) as Promise<Contract | null>;
}

export async function getContractParties(contractId: string): Promise<ContractParty[]> {
  const { data, error } = await supabase.from('contract_parties').select('*').eq('contract_id', contractId).order('role');
  if (error) throw new Error(error.message);
  return (data as ContractParty[]) ?? [];
}

export async function getContractVersions(contractId: string): Promise<ContractVersion[]> {
  const { data, error } = await supabase
    .from('contract_versions')
    .select('*')
    .eq('contract_id', contractId)
    .order('version', { ascending: false });
  if (error) throw new Error(error.message);
  return (data as ContractVersion[]) ?? [];
}

export async function getContractSignatures(contractId: string): Promise<ContractSignature[]> {
  const { data, error } = await supabase.from('contract_signatures').select('*').eq('contract_id', contractId);
  if (error) throw new Error(error.message);
  return (data as ContractSignature[]) ?? [];
}

export async function getContractEvents(contractId: string): Promise<ContractEvent[]> {
  const { data, error } = await supabase
    .from('contract_events')
    .select('*')
    .eq('contract_id', contractId)
    .order('created_at', { ascending: false })
    .limit(40);
  if (error) throw new Error(error.message);
  return (data as ContractEvent[]) ?? [];
}

export async function signContract(
  contractId: string,
  versionId: string,
  consentVersion: string,
  declaredName: string,
) {
  const { data, error } = await supabase.rpc('contract_sign', {
    p_contract_id: contractId,
    p_version_id: versionId,
    p_consent_version: consentVersion,
    p_declared_name: declaredName,
  });
  if (error) throw new Error(error.message);
  return data as {
    signed: boolean;
    completed: boolean;
    signed_at: string;
    hash: string;
    declaration?: string;
    declared_name?: string;
  };
}

/** True when at least one admin role has ever been granted — used by the admin gate. */
export async function adminExists(): Promise<boolean> {
  const { data, error } = await supabase.rpc('admin_exists');
  if (error) return false;
  return Boolean(data);
}

/* ---------------------------- admin phone login -------------------------- */
export async function adminPhoneLogin(phone: string, password: string) {
  const { data, error } = await supabase.rpc('admin_phone_login', {
    p_phone: phone,
    p_password: password,
  });
  if (error) throw new Error(error.message);
  return data as { ok: boolean; error?: 'invalid_credentials' | 'rate_limited'; email?: string; role?: string };
}

export async function adminSetLoginPhone(userId: string, phone: string) {
  const { error } = await supabase.rpc('admin_set_login_phone', { p_user_id: userId, p_phone: phone });
  if (error) throw new Error(error.message);
}

/* ------------------------------ invitations ----------------------------- */
export async function createInvitation(input: {
  contractId: string;
  email: string;
  fullName: string;
  expiresHours: number;
}): Promise<{ token: string; expires_at: string; invitation_id: string }> {
  const { data, error } = await supabase.rpc('contract_invite', {
    p_contract_id: input.contractId,
    p_email: input.email,
    p_full_name: input.fullName,
    p_expires_hours: input.expiresHours,
  });
  if (error) throw new Error(error.message);
  return data as { token: string; expires_at: string; invitation_id: string };
}

export async function listInvitations(contractId: string): Promise<ContractInvitation[]> {
  const { data, error } = await supabase
    .from('contract_invitations')
    .select('*')
    .eq('contract_id', contractId)
    .order('created_at', { ascending: false });
  if (error) throw new Error(error.message);
  return (data as ContractInvitation[]) ?? [];
}

export async function revokeInvitation(id: string) {
  const { error } = await supabase.rpc('contract_revoke_invitation', { p_invitation_id: id });
  if (error) throw new Error(error.message);
}

export async function previewInvitation(token: string) {
  const { data, error } = await supabase.rpc('invitation_preview', { p_token: token });
  if (error) throw new Error(error.message);
  return data as {
    valid: boolean;
    reason?: string;
    contract_title?: string;
    contract_id?: string;
    inviter?: string;
    party_role?: string;
    expires_at?: string;
  };
}

export async function acceptInvitation(token: string) {
  const { data, error } = await supabase.rpc('contract_accept_invitation', { p_token: token });
  if (error) throw new Error(error.message);
  return data as { contract_id: string };
}

/* -------------------------------- storage ------------------------------- */
export async function uploadPrivate(bucket: string, path: string, file: Blob, contentType: string) {
  const { error } = await supabase.storage.from(bucket).upload(path, file, {
    contentType,
    upsert: false,
    cacheControl: '3600',
  });
  if (error) throw new Error(error.message);
  return path;
}

export async function signedUrl(bucket: string, path: string, expires = 120) {
  const { data, error } = await supabase.storage.from(bucket).createSignedUrl(path, expires);
  if (error) throw new Error(error.message);
  return data.signedUrl;
}

/* --------------------------------- admin -------------------------------- */
export async function adminStats() {
  const { data, error } = await supabase.rpc('admin_stats');
  if (error) throw new Error(error.message);
  return data as {
    users: number;
    contracts: number;
    pending_verifications: number;
    approved_verifications: number;
    rejected_verifications: number;
    awaiting_signature: number;
    completed: number;
  };
}

export async function adminVerificationQueue(status?: string) {
  let query = supabase
    .from('verification_requests')
    .select('*')
    .order('submitted_at', { ascending: false, nullsFirst: false })
    .limit(100);
  if (status && status !== 'all') query = query.eq('status', status);
  const { data, error } = await query;
  if (error) throw new Error(error.message);

  const rows = (data ?? []) as unknown as { user_id: string }[];
  const ids = [...new Set(rows.map((r) => r.user_id).filter(Boolean))];
  if (!ids.length) return rows;

  // There is no FK from verification_requests.user_id to profiles, so PostgREST
  // cannot embed the profile — join on the client instead.
  const { data: profiles } = await supabase
    .from('profiles')
    .select('id, email, first_name, last_name')
    .in('id', ids);
  const byId = new Map((profiles ?? []).map((p) => [p.id, p]));
  return rows.map((row) => ({ ...row, profiles: byId.get(row.user_id) ?? null }));
}

export async function adminReview(requestId: string, decision: 'approved' | 'rejected' | 'resubmission_required', reason: string) {
  const { data, error } = await supabase.rpc('admin_verification_review', {
    p_request_id: requestId,
    p_decision: decision,
    p_reason: reason,
  });
  if (error) throw new Error(error.message);
  return data;
}

export async function adminSetRole(userId: string, role: string | null) {
  const { error } = await supabase.rpc('admin_set_role', { p_user_id: userId, p_role: role });
  if (error) throw new Error(error.message);
}

export async function adminUsers(search?: string) {
  let query = supabase
    .from('profiles')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(100);
  if (search?.trim()) query = query.or(`email.ilike.%${search}%,first_name.ilike.%${search}%,last_name.ilike.%${search}%`);
  const { data, error } = await query;
  if (error) throw new Error(error.message);

  const rows = data ?? [];
  if (!rows.length) return rows;

  // Same here: admin_roles has no FK to profiles, so the embed fails — join manually.
  const { data: roles } = await supabase
    .from('admin_roles')
    .select('user_id, role')
    .in('user_id', rows.map((r) => r.id));
  const byId = new Map<string, { role: string }[]>();
  for (const row of roles ?? []) {
    const list = byId.get(row.user_id) ?? [];
    list.push({ role: row.role });
    byId.set(row.user_id, list);
  }
  return rows.map((row) => ({ ...row, admin_roles: byId.get(row.id) ?? [] }));
}

export async function adminAuditLogs() {
  const { data, error } = await supabase.from('audit_logs').select('*').order('created_at', { ascending: false }).limit(80);
  if (error) throw new Error(error.message);
  return data ?? [];
}
