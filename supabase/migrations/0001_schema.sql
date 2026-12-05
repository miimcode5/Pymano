-- ============================================================================
-- PEYMANO · 0001 — core schema
-- PostgreSQL / Supabase. All application tables live in the public schema,
-- are protected by RLS (0002) and use UUID primary keys.
-- ============================================================================

create extension if not exists pgcrypto with schema extensions;

-- ---------------------------------------------------------------- enum types
do $$ begin
  create type public.user_role as enum ('user', 'reviewer', 'support_admin', 'super_admin');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.verification_status as enum (
    'not_started', 'profile_incomplete', 'waiting_for_submission', 'submitted',
    'under_review', 'approved', 'rejected', 'resubmission_required'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.contract_status as enum (
    'draft', 'awaiting_verification', 'under_review', 'awaiting_second_party',
    'awaiting_approval', 'partially_approved', 'completed', 'rejected',
    'cancelled', 'expired'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.verification_doc_kind as enum ('national_id_front', 'national_id_back', 'passport');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.notification_category as enum ('verification', 'contract', 'invitation', 'system', 'admin');
exception when duplicate_object then null; end $$;

-- ---------------------------------------------------------------- utilities
create or replace function public.tg_set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

-- ---------------------------------------------------------------- profiles
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  first_name text not null default '',
  last_name text not null default '',
  full_name text not null default '',
  phone text not null default '',
  city text not null default '',
  avatar_seed text,
  role public.user_role not null default 'user',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists profiles_email_key on public.profiles (lower(email));

drop trigger if exists profiles_updated_at on public.profiles;
create trigger profiles_updated_at before update on public.profiles
for each row execute function public.tg_set_updated_at();

-- New auth user → profile row. Role is never taken from user metadata.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  fname text := coalesce(meta->>'first_name', '');
  lname text := coalesce(meta->>'last_name', '');
  full  text := coalesce(meta->>'full_name', trim(fname || ' ' || lname));
begin
  insert into public.profiles (id, email, first_name, last_name, full_name, phone, avatar_seed)
  values (
    new.id,
    lower(coalesce(new.email, '')),
    fname,
    lname,
    full,
    coalesce(meta->>'phone', ''),
    new.id::text
  )
  on conflict (id) do nothing;

  insert into public.identity_profiles (user_id, verification_status)
  values (new.id, 'profile_incomplete')
  on conflict (user_id) do nothing;

  return new;
end $$;

-- ---------------------------------------------------------------- identity
create table if not exists public.identity_profiles (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  legal_name text not null default '',
  national_id text not null default '',
  birth_date date,
  phone text not null default '',
  address text not null default '',
  postal_code text not null default '',
  consent_version text not null default '',
  consent_at timestamptz,
  verification_status public.verification_status not null default 'profile_incomplete',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint national_id_format check (national_id = '' or national_id ~ '^[0-9]{10}$')
);
create index if not exists identity_profiles_status_idx on public.identity_profiles (verification_status);

drop trigger if exists identity_profiles_updated_at on public.identity_profiles;
create trigger identity_profiles_updated_at before update on public.identity_profiles
for each row execute function public.tg_set_updated_at();

-- A verified identity's national id may only change through re-verification.
create or replace function public.tg_guard_identity_change()
returns trigger language plpgsql as $$
begin
  if old.verification_status = 'approved'
     and new.national_id is distinct from old.national_id
     and current_setting('peymano.allow_identity_change', true) is distinct from 'on' then
    raise exception 'کد ملی تأییدشده قابل تغییر نیست؛ احراز هویت مجدد لازم است.';
  end if;
  return new;
end $$;

drop trigger if exists identity_guard on public.identity_profiles;
create trigger identity_guard before update on public.identity_profiles
for each row execute function public.tg_guard_identity_change();

-- ---------------------------------------------------------------- templates
create table if not exists public.contract_templates (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  description text not null default '',
  category text not null default 'عمومی',
  icon text not null default 'FileText',
  default_clauses text[] not null default '{}',
  sort integer not null default 0,
  enabled boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists contract_templates_updated_at on public.contract_templates;
create trigger contract_templates_updated_at before update on public.contract_templates
for each row execute function public.tg_set_updated_at();

create table if not exists public.contract_template_versions (
  id uuid primary key default gen_random_uuid(),
  template_id uuid not null references public.contract_templates (id) on delete cascade,
  version integer not null default 1,
  snapshot jsonb not null default '{}'::jsonb,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  unique (template_id, version)
);

-- ---------------------------------------------------------------- contracts
create sequence if not exists public.contract_reference_seq start 1000;

create table if not exists public.contracts (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique,
  owner_id uuid not null references public.profiles (id) on delete restrict,
  template_slug text not null,
  title text not null,
  status public.contract_status not null default 'draft',
  version integer not null default 1,
  data jsonb not null,
  document_hash text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  completed_at timestamptz
);
create index if not exists contracts_owner_idx on public.contracts (owner_id);
create index if not exists contracts_status_idx on public.contracts (status);

drop trigger if exists contracts_updated_at on public.contracts;
create trigger contracts_updated_at before update on public.contracts
for each row execute function public.tg_set_updated_at();

-- Immutable audit of every contract version payload.
create table if not exists public.contract_versions (
  id uuid primary key default gen_random_uuid(),
  contract_id uuid not null references public.contracts (id) on delete cascade,
  version integer not null,
  data jsonb not null,
  document_hash text,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  unique (contract_id, version)
);

-- Explicit party membership drives RLS for contracts.
create table if not exists public.contract_parties (
  id uuid primary key default gen_random_uuid(),
  contract_id uuid not null references public.contracts (id) on delete cascade,
  user_id uuid references public.profiles (id) on delete set null,
  role text not null check (role in ('first', 'second')),
  name text not null default '',
  email text not null default '',
  phone text not null default '',
  title text not null default '',
  created_at timestamptz not null default now(),
  unique (contract_id, role)
);

create table if not exists public.contract_invitations (
  id uuid primary key default gen_random_uuid(),
  contract_id uuid not null references public.contracts (id) on delete cascade,
  token_hash text not null unique,
  email text not null default '',
  expires_at timestamptz not null,
  used_at timestamptz,
  revoked_at timestamptz,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.contract_signatures (
  id uuid primary key default gen_random_uuid(),
  contract_id uuid not null references public.contracts (id) on delete cascade,
  version integer not null,
  user_id uuid not null references public.profiles (id) on delete restrict,
  role text not null check (role in ('first', 'second')),
  document_hash text not null,
  consent_version text not null,
  method text not null default 'click_consent_plus_identity',
  signed_at timestamptz not null default now(),
  auth_context jsonb not null default '{}'::jsonb,
  unique (contract_id, version, role)
);
create index if not exists contract_signatures_contract_idx on public.contract_signatures (contract_id);

-- Signed versions are immutable.
create or replace function public.tg_block_signature_mutation()
returns trigger language plpgsql as $$
begin
  raise exception 'رکورد امضا تغییرناپذیر است.';
end $$;

drop trigger if exists signatures_immutable_update on public.contract_signatures;
create trigger signatures_immutable_update before update on public.contract_signatures
for each row execute function public.tg_block_signature_mutation();

drop trigger if exists signatures_immutable_delete on public.contract_signatures;
create trigger signatures_immutable_delete before delete on public.contract_signatures
for each row execute function public.tg_block_signature_mutation();

-- ---------------------------------------------------------------- verification
create table if not exists public.verification_challenges (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  challenge text not null,
  expires_at timestamptz not null,
  consumed_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists verification_challenges_user_idx on public.verification_challenges (user_id, created_at desc);

create table if not exists public.verification_requests (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique,
  user_id uuid not null references public.profiles (id) on delete cascade,
  contract_id uuid references public.contracts (id) on delete set null,
  status public.verification_status not null default 'submitted',
  challenge text not null,
  challenge_expires_at timestamptz not null,
  document_type text not null default 'national_id' check (document_type in ('national_id', 'passport')),
  history jsonb not null default '[]'::jsonb,
  submitted_at timestamptz,
  reviewed_at timestamptz,
  reviewer_id uuid references public.profiles (id) on delete set null,
  reviewer_name text,
  decision_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists verification_requests_status_idx on public.verification_requests (status, submitted_at desc);
create index if not exists verification_requests_user_idx on public.verification_requests (user_id);

drop trigger if exists verification_requests_updated_at on public.verification_requests;
create trigger verification_requests_updated_at before update on public.verification_requests
for each row execute function public.tg_set_updated_at();

create table if not exists public.verification_documents (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.verification_requests (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  kind public.verification_doc_kind not null,
  storage_path text not null,
  mime text not null default 'image/jpeg',
  size bigint not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.verification_videos (
  request_id uuid primary key references public.verification_requests (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  storage_path text not null,
  mime text not null default 'video/webm',
  size bigint not null default 0,
  duration_ms integer not null default 0,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------- notifications
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  title text not null,
  body text not null default '',
  category public.notification_category not null default 'system',
  related_path text,
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists notifications_user_idx on public.notifications (user_id, created_at desc);

-- ---------------------------------------------------------------- audit
create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles (id) on delete set null,
  actor_name text not null default 'سیستم',
  action text not null,
  entity text not null,
  entity_id text,
  meta jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists audit_logs_created_idx on public.audit_logs (created_at desc);

-- ---------------------------------------------------------------- permissions
create table if not exists public.admin_permissions (
  role public.user_role not null,
  capability text not null,
  allowed boolean not null default false,
  primary key (role, capability)
);

-- ---------------------------------------------------------------- helpers
create or replace function public.current_user_role()
returns public.user_role language sql stable security definer set search_path = public as $$
  select coalesce((select role from public.profiles where id = auth.uid()), 'user'::public.user_role);
$$;

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select public.current_user_role() in ('reviewer', 'support_admin', 'super_admin');
$$;

create or replace function public.is_super_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select public.current_user_role() = 'super_admin';
$$;

create or replace function public.contract_role(p_contract uuid)
returns text language sql stable security definer set search_path = public as $$
  select cp.role from public.contract_parties cp
  where cp.contract_id = p_contract and cp.user_id = auth.uid()
  limit 1;
$$;

create or replace function public.notify_user(p_user uuid, p_title text, p_body text, p_category public.notification_category, p_path text)
returns void language sql security definer set search_path = public as $$
  insert into public.notifications (user_id, title, body, category, related_path)
  values (p_user, p_title, p_body, p_category, p_path);
$$;

create or replace function public.write_audit(p_action text, p_entity text, p_entity_id text, p_meta jsonb default '{}'::jsonb)
returns void language sql security definer set search_path = public as $$
  insert into public.audit_logs (actor_id, actor_name, action, entity, entity_id, meta)
  values (
    auth.uid(),
    coalesce((select full_name from public.profiles where id = auth.uid()), 'سیستم'),
    p_action, p_entity, p_entity_id, coalesce(p_meta, '{}'::jsonb)
  );
$$;
