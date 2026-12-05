-- ============================================================================
-- PEYMANO | Integrity guards, audit triggers and privilege hardening
-- Migration: 20261205190200_guards_and_immutability
--
-- This migration is the authoritative mirror of what was applied to the
-- production project. It hardens the platform after the base schema:
--   * contract status can never leave `completed`
--   * signatures and audit rows are append-only (purge only with a session flag)
--   * locked contract versions can never be edited
--   * every role change / verification decision writes its own audit row
--   * SECURITY DEFINER helpers get a fixed search_path that includes the
--     `extensions` schema where pgcrypto (digest, gen_random_bytes) lives
-- ============================================================================

-- ----------------------------------------------------------------------------
-- Contract status guard: a completed contract is terminal
-- ----------------------------------------------------------------------------
create or replace function public.clamp_contract_status()
returns trigger
language plpgsql
as $$
begin
  if old.status = 'completed' and new.status <> 'completed' then
    raise exception 'وضعیت قرارداد نهایی‌شده تغییرپذیر نیست.';
  end if;
  return new;
end;
$$;

drop trigger if exists contracts_status_guard on public.contracts;
create trigger contracts_status_guard
before update on public.contracts
for each row execute function public.clamp_contract_status();

-- ----------------------------------------------------------------------------
-- Append-only records. Maintenance/purge is possible only inside a session
-- that explicitly opts in with: select set_config('peymano.allow_purge','on',false);
-- ----------------------------------------------------------------------------
create or replace function public.prevent_signature_mutation()
returns trigger
language plpgsql
as $$
begin
  if current_setting('peymano.allow_purge', true) = 'on' then
    if tg_op = 'DELETE' then return old; else return new; end if;
  end if;
  raise exception 'رکوردهای تأیید، امضا و لاگ حسابرسی غیرقابل تغییر هستند.';
end;
$$;

drop trigger if exists signatures_immutable on public.contract_signatures;
create trigger signatures_immutable
before update or delete on public.contract_signatures
for each row execute function public.prevent_signature_mutation();

drop trigger if exists audit_immutable on public.audit_logs;
create trigger audit_immutable
before update or delete on public.audit_logs
for each row execute function public.prevent_signature_mutation();

-- ----------------------------------------------------------------------------
-- A locked (finalized) contract version is frozen
-- ----------------------------------------------------------------------------
create or replace function public.prevent_locked_version_change()
returns trigger
language plpgsql
as $$
begin
  if old.is_locked then
    raise exception 'نسخه نهایی قرارداد قابل تغییر نیست.';
  end if;
  return new;
end;
$$;

drop trigger if exists contract_versions_lock on public.contract_versions;
create trigger contract_versions_lock
before update on public.contract_versions
for each row execute function public.prevent_locked_version_change();

-- ----------------------------------------------------------------------------
-- Automatic audit trails
-- ----------------------------------------------------------------------------
create or replace function public.log_role_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.audit_logs (actor_id, actor_role, action, entity_type, entity_id, metadata)
  values (
    auth.uid(),
    (select role from public.admin_roles where user_id = auth.uid()),
    'admin.role_changed',
    'user',
    coalesce(new.user_id, old.user_id),
    jsonb_build_object('role', coalesce(new.role, old.role), 'action', tg_op)
  );
  return coalesce(new, old);
end;
$$;

drop trigger if exists admin_roles_audit on public.admin_roles;
create trigger admin_roles_audit
after insert or update or delete on public.admin_roles
for each row execute function public.log_role_change();

create or replace function public.audit_verification_review()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if old.status is distinct from new.status
     and new.status in ('approved', 'rejected', 'resubmission_required') then
    insert into public.audit_logs (actor_id, action, entity_type, entity_id, metadata)
    values (
      new.reviewer_id,
      'verification.' || new.status,
      'verification_request',
      new.id,
      jsonb_build_object('reason', new.decision_reason)
    );
  end if;
  return new;
end;
$$;

drop trigger if exists verification_review_audit on public.verification_requests;
create trigger verification_review_audit
after update on public.verification_requests
for each row execute function public.audit_verification_review();

-- ----------------------------------------------------------------------------
-- pgcrypto lives in the `extensions` schema on Supabase; every SECURITY DEFINER
-- routine that hashes a payload or derives a token must see it.
-- ----------------------------------------------------------------------------
alter function public.gen_reference(text) set search_path = public, extensions;
alter function public.contract_save_draft(uuid, jsonb, text, numeric) set search_path = public, extensions;
alter function public.contract_invite(uuid, text, text, integer) set search_path = public, extensions;
alter function public.invitation_preview(text) set search_path = public, extensions;
alter function public.contract_accept_invitation(text) set search_path = public, extensions;
alter function public.contract_sign(uuid, uuid, text) set search_path = public, extensions;

-- ----------------------------------------------------------------------------
-- Grants: RPCs are for authenticated sessions, invitation preview also for anon
-- ----------------------------------------------------------------------------
grant execute on function public.contract_create(uuid) to authenticated;
grant execute on function public.contract_save_draft(uuid, jsonb, text, numeric) to authenticated;
grant execute on function public.contract_submit(uuid) to authenticated;
grant execute on function public.contract_invite(uuid, text, text, integer) to authenticated;
grant execute on function public.contract_revoke_invitation(uuid) to authenticated;
grant execute on function public.contract_accept_invitation(text) to authenticated, anon;
grant execute on function public.invitation_preview(text) to authenticated, anon;
grant execute on function public.contract_party_status(uuid) to authenticated;
grant execute on function public.contract_sign(uuid, uuid, text) to authenticated;
grant execute on function public.verification_start() to authenticated;
grant execute on function public.verification_new_challenge(uuid) to authenticated;
grant execute on function public.verification_submit(uuid, uuid, jsonb, jsonb) to authenticated;
grant execute on function public.admin_stats() to authenticated;
grant execute on function public.admin_verification_review(uuid, text, text) to authenticated;
grant execute on function public.admin_set_role(uuid, text) to authenticated;
grant execute on function public.request_data_deletion() to authenticated;
