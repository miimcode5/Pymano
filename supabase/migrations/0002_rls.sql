-- ============================================================================
-- PEYMANO · 0002 — Row Level Security
-- Principle: every exposed table is locked down; the browser may only read and
-- write its own rows. Decisions and signing go through service-role functions.
-- ============================================================================

alter table public.profiles enable row level security;
alter table public.identity_profiles enable row level security;
alter table public.contract_templates enable row level security;
alter table public.contract_template_versions enable row level security;
alter table public.contracts enable row level security;
alter table public.contract_versions enable row level security;
alter table public.contract_parties enable row level security;
alter table public.contract_invitations enable row level security;
alter table public.contract_signatures enable row level security;
alter table public.verification_challenges enable row level security;
alter table public.verification_requests enable row level security;
alter table public.verification_documents enable row level security;
alter table public.verification_videos enable row level security;
alter table public.notifications enable row level security;
alter table public.audit_logs enable row level security;
alter table public.admin_permissions enable row level security;

-- ---------------------------------------------------------------- profiles
drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles for select to authenticated
using (id = auth.uid() or public.is_admin());

drop policy if exists profiles_update_self on public.profiles;
create policy profiles_update_self on public.profiles for update to authenticated
using (id = auth.uid()) with check (id = auth.uid());

-- Role escalation is impossible from the client: the column is not writable.
-- A table-level grant would override a column revoke, so the table grant is
-- dropped and only the harmless columns are re-granted.
revoke update on public.profiles from authenticated, anon;
grant update (first_name, last_name, full_name, phone, city, avatar_seed)
  on public.profiles to authenticated;

-- ---------------------------------------------------------------- identity
drop policy if exists identity_select on public.identity_profiles;
create policy identity_select on public.identity_profiles for select to authenticated
using (user_id = auth.uid() or public.is_admin());

drop policy if exists identity_upsert on public.identity_profiles;
create policy identity_upsert on public.identity_profiles for insert to authenticated
with check (user_id = auth.uid());

drop policy if exists identity_update on public.identity_profiles;
create policy identity_update on public.identity_profiles for update to authenticated
using (user_id = auth.uid()) with check (user_id = auth.uid());

-- verification_status is server controlled
revoke update on public.identity_profiles from authenticated, anon;
grant update (legal_name, national_id, birth_date, phone, address, postal_code, consent_version, consent_at, updated_at)
  on public.identity_profiles to authenticated;

-- ---------------------------------------------------------------- templates
drop policy if exists templates_select on public.contract_templates;
create policy templates_select on public.contract_templates for select to authenticated
using (enabled or public.is_admin());

drop policy if exists templates_admin_write on public.contract_templates;
create policy templates_admin_write on public.contract_templates for all to authenticated
using (public.is_super_admin()) with check (public.is_super_admin());

drop policy if exists template_versions_select on public.contract_template_versions;
create policy template_versions_select on public.contract_template_versions for select to authenticated
using (public.is_admin());

drop policy if exists template_versions_write on public.contract_template_versions;
create policy template_versions_write on public.contract_template_versions for insert to authenticated
with check (public.is_super_admin());

-- ---------------------------------------------------------------- contracts
drop policy if exists contracts_select on public.contracts;
create policy contracts_select on public.contracts for select to authenticated
using (
  owner_id = auth.uid()
  or public.is_admin()
  or exists (
    select 1 from public.contract_parties cp
    where cp.contract_id = contracts.id and cp.user_id = auth.uid()
  )
);

drop policy if exists contracts_insert on public.contracts;
create policy contracts_insert on public.contracts for insert to authenticated
with check (owner_id = auth.uid() and status = 'draft');

drop policy if exists contracts_update_owner on public.contracts;
create policy contracts_update_owner on public.contracts for update to authenticated
using (
  (owner_id = auth.uid() and status <> 'completed')
  or (public.is_admin() and status <> 'completed')
)
with check (status <> 'completed' or public.is_admin());

drop policy if exists contracts_delete_draft on public.contracts;
create policy contracts_delete_draft on public.contracts for delete to authenticated
using (owner_id = auth.uid() and status = 'draft');

drop policy if exists contract_versions_select on public.contract_versions;
create policy contract_versions_select on public.contract_versions for select to authenticated
using (
  exists (
    select 1 from public.contracts c
    where c.id = contract_versions.contract_id
      and (c.owner_id = auth.uid() or public.is_admin()
        or exists (select 1 from public.contract_parties cp where cp.contract_id = c.id and cp.user_id = auth.uid()))
  )
);

drop policy if exists contract_parties_select on public.contract_parties;
create policy contract_parties_select on public.contract_parties for select to authenticated
using (
  user_id = auth.uid() or public.is_admin()
  or exists (select 1 from public.contracts c where c.id = contract_parties.contract_id and c.owner_id = auth.uid())
);

drop policy if exists contract_parties_owner_write on public.contract_parties;
create policy contract_parties_owner_write on public.contract_parties for insert to authenticated
with check (exists (select 1 from public.contracts c where c.id = contract_parties.contract_id and c.owner_id = auth.uid()));

-- ---------------------------------------------------------------- invitations
drop policy if exists invitations_select on public.contract_invitations;
create policy invitations_select on public.contract_invitations for select to authenticated
using (
  public.is_admin()
  or exists (select 1 from public.contracts c where c.id = contract_invitations.contract_id and c.owner_id = auth.uid())
);

drop policy if exists invitations_revoke on public.contract_invitations;
create policy invitations_revoke on public.contract_invitations for update to authenticated
using (exists (select 1 from public.contracts c where c.id = contract_invitations.contract_id and c.owner_id = auth.uid()))
with check (true);

-- The token hash never leaves the server: only these columns are readable.
revoke select on public.contract_invitations from authenticated, anon;
grant select (id, contract_id, email, expires_at, used_at, revoked_at, created_at)
  on public.contract_invitations to authenticated;
grant update (revoked_at) on public.contract_invitations to authenticated;

-- ---------------------------------------------------------------- signatures
drop policy if exists signatures_select on public.contract_signatures;
create policy signatures_select on public.contract_signatures for select to authenticated
using (
  user_id = auth.uid() or public.is_admin()
  or exists (select 1 from public.contracts c where c.id = contract_signatures.contract_id and c.owner_id = auth.uid())
);

-- Inserts are only performed by the sign-contract Edge Function (service role).

-- ---------------------------------------------------------------- verification
drop policy if exists challenges_select on public.verification_challenges;
create policy challenges_select on public.verification_challenges for select to authenticated
using (user_id = auth.uid());

drop policy if exists verification_select on public.verification_requests;
create policy verification_select on public.verification_requests for select to authenticated
using (user_id = auth.uid() or public.is_admin());

drop policy if exists verification_docs_select on public.verification_documents;
create policy verification_docs_select on public.verification_documents for select to authenticated
using (user_id = auth.uid() or public.is_admin());

drop policy if exists verification_videos_select on public.verification_videos;
create policy verification_videos_select on public.verification_videos for select to authenticated
using (user_id = auth.uid() or public.is_admin());

-- ---------------------------------------------------------------- notifications
drop policy if exists notifications_select on public.notifications;
create policy notifications_select on public.notifications for select to authenticated
using (user_id = auth.uid());

drop policy if exists notifications_mark_read on public.notifications;
create policy notifications_mark_read on public.notifications for update to authenticated
using (user_id = auth.uid()) with check (user_id = auth.uid());

revoke update on public.notifications from authenticated, anon;
grant update (read_at) on public.notifications to authenticated;

-- ---------------------------------------------------------------- audit
drop policy if exists audit_select_admin on public.audit_logs;
create policy audit_select_admin on public.audit_logs for select to authenticated
using (public.is_admin());

drop policy if exists permissions_select on public.admin_permissions;
create policy permissions_select on public.admin_permissions for select to authenticated
using (true);
