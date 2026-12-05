-- ============================================================================
-- PEYMANO | Core schema, Row Level Security, storage and business functions
-- Migration: 20261205190000_core_platform
-- ============================================================================

create extension if not exists pgcrypto;

-- ----------------------------------------------------------------------------
-- Utility
-- ----------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create or replace function public.gen_reference(prefix text)
returns text
language sql
volatile
as $$
  select prefix || '-' || to_char(now(), 'YYMM') || '-' || upper(substr(encode(gen_random_bytes(4), 'hex'), 1, 6));
$$;

-- ----------------------------------------------------------------------------
-- Profiles (public-facing account data, separated from sensitive identity data)
-- ----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  first_name text,
  last_name text,
  phone text,
  city text,
  avatar_seed text not null default gen_random_uuid()::text,
  avatar_config jsonb not null default '{}'::jsonb,
  onboarding_completed boolean not null default false,
  identity_status text not null default 'not_started'
    check (identity_status in ('not_started','profile_incomplete','waiting_for_submission','submitted','under_review','approved','rejected','resubmission_required')),
  locale text not null default 'fa',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists profiles_email_idx on public.profiles (lower(email));
create index if not exists profiles_identity_status_idx on public.profiles (identity_status);

drop trigger if exists profiles_updated_at on public.profiles;
create trigger profiles_updated_at before update on public.profiles
for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- Admin roles & permission matrix
-- ----------------------------------------------------------------------------
create table if not exists public.admin_roles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('super_admin','verification_reviewer','support_admin')),
  granted_by uuid references auth.users(id) on delete set null,
  granted_at timestamptz not null default now()
);

create table if not exists public.admin_permissions (
  role text not null,
  permission text not null,
  primary key (role, permission)
);

-- ----------------------------------------------------------------------------
-- Identity profile (sensitive — never exposed to counterparties)
-- ----------------------------------------------------------------------------
create table if not exists public.identity_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  legal_first_name text,
  legal_last_name text,
  father_name text,
  birth_date date,
  national_id text,
  id_type text not null default 'national_id' check (id_type in ('national_id','passport','other')),
  id_number text,
  address text,
  postal_code text,
  phone text,
  consent_version text,
  consent_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists identity_profiles_updated_at on public.identity_profiles;
create trigger identity_profiles_updated_at before update on public.identity_profiles
for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- Verification workflow
-- ----------------------------------------------------------------------------
create table if not exists public.verification_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'waiting_for_submission'
    check (status in ('not_started','profile_incomplete','waiting_for_submission','submitted','under_review','approved','rejected','resubmission_required')),
  reference_code text not null default public.gen_reference('VRF'),
  submitted_at timestamptz,
  reviewed_at timestamptz,
  reviewer_id uuid references auth.users(id) on delete set null,
  decision_reason text,
  resubmission_count int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists one_active_verification_per_user
  on public.verification_requests (user_id)
  where status in ('waiting_for_submission','submitted','under_review','approved');

create index if not exists verification_status_idx on public.verification_requests (status, submitted_at desc);

drop trigger if exists verification_requests_updated_at on public.verification_requests;
create trigger verification_requests_updated_at before update on public.verification_requests
for each row execute function public.set_updated_at();

create table if not exists public.verification_challenges (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.verification_requests(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  phrase text not null,
  expires_at timestamptz not null,
  used_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.verification_documents (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.verification_requests(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null default 'front',
  storage_path text not null,
  mime_type text,
  size_bytes bigint,
  sha256 text,
  created_at timestamptz not null default now()
);

create index if not exists verification_documents_request_idx on public.verification_documents (request_id);

create table if not exists public.verification_videos (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.verification_requests(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  challenge_id uuid references public.verification_challenges(id) on delete set null,
  storage_path text not null,
  mime_type text,
  size_bytes bigint,
  duration_seconds int,
  created_at timestamptz not null default now()
);

create table if not exists public.verification_history (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.verification_requests(id) on delete cascade,
  actor_id uuid references auth.users(id) on delete set null,
  action text not null,
  from_status text,
  to_status text not null,
  reason text,
  created_at timestamptz not null default now()
);

create index if not exists verification_history_request_idx on public.verification_history (request_id, created_at desc);

-- ----------------------------------------------------------------------------
-- Contract templates
-- ----------------------------------------------------------------------------
create table if not exists public.contract_templates (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  description text not null default '',
  category text not null default 'عمومی',
  icon text not null default 'file-text',
  is_active boolean not null default true,
  sort_order int not null default 0,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists contract_templates_updated_at on public.contract_templates;
create trigger contract_templates_updated_at before update on public.contract_templates
for each row execute function public.set_updated_at();

create table if not exists public.contract_template_versions (
  id uuid primary key default gen_random_uuid(),
  template_id uuid not null references public.contract_templates(id) on delete cascade,
  version int not null default 1,
  payload jsonb not null default '{}'::jsonb,
  is_current boolean not null default true,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (template_id, version)
);

-- ----------------------------------------------------------------------------
-- Contracts
-- ----------------------------------------------------------------------------
create table if not exists public.contracts (
  id uuid primary key default gen_random_uuid(),
  reference_code text not null unique default public.gen_reference('PMN'),
  template_id uuid references public.contract_templates(id) on delete set null,
  template_version_id uuid references public.contract_template_versions(id) on delete set null,
  created_by uuid not null references auth.users(id) on delete cascade,
  title text not null default 'قرارداد جدید',
  status text not null default 'draft'
    check (status in ('draft','in_review','awaiting_second_party','awaiting_signature','completed','cancelled')),
  currency text not null default 'IRT',
  amount numeric(16,2),
  current_version int not null default 1,
  submitted_at timestamptz,
  completed_at timestamptz,
  cancelled_at timestamptz,
  legal_hold boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists contracts_created_by_idx on public.contracts (created_by, updated_at desc);
create index if not exists contracts_status_idx on public.contracts (status, updated_at desc);

drop trigger if exists contracts_updated_at on public.contracts;
create trigger contracts_updated_at before update on public.contracts
for each row execute function public.set_updated_at();

create table if not exists public.contract_versions (
  id uuid primary key default gen_random_uuid(),
  contract_id uuid not null references public.contracts(id) on delete cascade,
  version int not null default 1,
  payload jsonb not null default '{}'::jsonb,
  sha256 text,
  is_locked boolean not null default false,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (contract_id, version)
);

create table if not exists public.contract_parties (
  id uuid primary key default gen_random_uuid(),
  contract_id uuid not null references public.contracts(id) on delete cascade,
  user_id uuid references auth.users(id) on delete set null,
  role text not null check (role in ('first_party','second_party')),
  full_name text not null default '',
  email text,
  phone text,
  organization text,
  joined_at timestamptz,
  created_at timestamptz not null default now(),
  unique (contract_id, role)
);

create index if not exists contract_parties_user_idx on public.contract_parties (user_id);

create table if not exists public.contract_invitations (
  id uuid primary key default gen_random_uuid(),
  contract_id uuid not null references public.contracts(id) on delete cascade,
  party_role text not null default 'second_party',
  email text,
  token_hash text not null unique,
  expires_at timestamptz not null,
  used_at timestamptz,
  used_by uuid references auth.users(id) on delete set null,
  revoked_at timestamptz,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.contract_signatures (
  id uuid primary key default gen_random_uuid(),
  contract_id uuid not null references public.contracts(id) on delete cascade,
  contract_version_id uuid not null references public.contract_versions(id) on delete cascade,
  contract_version int not null,
  signer_id uuid not null references auth.users(id) on delete cascade,
  party_role text not null check (party_role in ('first_party','second_party')),
  document_hash text not null,
  consent_version text not null,
  auth_context jsonb not null default '{}'::jsonb,
  user_agent text,
  signed_at timestamptz not null default now(),
  unique (contract_version_id, signer_id),
  unique (contract_version_id, party_role)
);

create index if not exists contract_signatures_contract_idx on public.contract_signatures (contract_id);

create table if not exists public.contract_events (
  id uuid primary key default gen_random_uuid(),
  contract_id uuid not null references public.contracts(id) on delete cascade,
  actor_id uuid references auth.users(id) on delete set null,
  event_type text not null,
  message text not null,
  metadata jsonb,
  created_at timestamptz not null default now()
);

create index if not exists contract_events_contract_idx on public.contract_events (contract_id, created_at desc);

-- ----------------------------------------------------------------------------
-- Notifications, audit, settings
-- ----------------------------------------------------------------------------
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  type text not null,
  title text not null,
  body text,
  link text,
  severity text not null default 'info' check (severity in ('info','success','warning','error')),
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists notifications_user_idx on public.notifications (user_id, created_at desc);

create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references auth.users(id) on delete set null,
  actor_role text,
  action text not null,
  entity_type text not null,
  entity_id uuid,
  metadata jsonb,
  ip_hash text,
  created_at timestamptz not null default now()
);

create index if not exists audit_logs_created_idx on public.audit_logs (created_at desc);

create table if not exists public.app_settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- Authorization helpers (SECURITY DEFINER avoids RLS recursion)
-- ----------------------------------------------------------------------------
create or replace function public.is_admin(uid uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.admin_roles where user_id = uid);
$$;

create or replace function public.has_admin_role(uid uuid, roles text[])
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.admin_roles where user_id = uid and role = any(roles));
$$;

create or replace function public.is_contract_party(p_contract_id uuid, uid uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.contract_parties
    where contract_id = p_contract_id and user_id = uid
  );
$$;

create or replace function public.can_access_contract(p_contract_id uuid, uid uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.is_contract_party(p_contract_id, uid) or public.is_admin(uid);
$$;

create or replace function public.identity_approved(uid uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.verification_requests
    where user_id = uid and status = 'approved'
  );
$$;

-- ----------------------------------------------------------------------------
-- New user bootstrap
-- ----------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, first_name, last_name, avatar_seed)
  values (
    new.id,
    coalesce(new.email, ''),
    nullif(new.raw_user_meta_data->>'first_name', ''),
    nullif(new.raw_user_meta_data->>'last_name', ''),
    new.id::text
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
for each row execute function public.handle_new_user();

-- ----------------------------------------------------------------------------
-- Immutability guards
-- ----------------------------------------------------------------------------
create or replace function public.guard_locked_version()
returns trigger
language plpgsql
as $$
begin
  if tg_op = 'UPDATE' and old.is_locked and not public.is_admin(auth.uid()) then
    raise exception 'این نسخه تأیید شده و غیرقابل تغییر است.';
  end if;
  if tg_op = 'DELETE' and old.is_locked then
    raise exception 'حذف نسخه تأیید شده مجاز نیست.';
  end if;
  return coalesce(new, old);
end;
$$;

drop trigger if exists contract_versions_guard on public.contract_versions;
create trigger contract_versions_guard before update or delete on public.contract_versions
for each row execute function public.guard_locked_version();

create or replace function public.guard_signature()
returns trigger
language plpgsql
as $$
begin
  raise exception 'تأیید الکترونیکی غیرقابل تغییر و حذف است.';
end;
$$;

drop trigger if exists contract_signatures_guard on public.contract_signatures;
create trigger contract_signatures_guard before update or delete on public.contract_signatures
for each row execute function public.guard_signature();

create or replace function public.guard_audit()
returns trigger
language plpgsql
as $$
begin
  raise exception 'سوابق حسابرسی غیرقابل تغییر است.';
end;
$$;

drop trigger if exists audit_logs_guard on public.audit_logs;
create trigger audit_logs_guard before update or delete on public.audit_logs
for each row execute function public.guard_audit();

-- ----------------------------------------------------------------------------
-- Row Level Security
-- ----------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.identity_profiles enable row level security;
alter table public.admin_roles enable row level security;
alter table public.admin_permissions enable row level security;
alter table public.verification_requests enable row level security;
alter table public.verification_challenges enable row level security;
alter table public.verification_documents enable row level security;
alter table public.verification_videos enable row level security;
alter table public.verification_history enable row level security;
alter table public.contract_templates enable row level security;
alter table public.contract_template_versions enable row level security;
alter table public.contracts enable row level security;
alter table public.contract_versions enable row level security;
alter table public.contract_parties enable row level security;
alter table public.contract_invitations enable row level security;
alter table public.contract_signatures enable row level security;
alter table public.contract_events enable row level security;
alter table public.notifications enable row level security;
alter table public.audit_logs enable row level security;
alter table public.app_settings enable row level security;

-- profiles
drop policy if exists "profiles self read" on public.profiles;
create policy "profiles self read" on public.profiles
  for select using (id = auth.uid() or public.is_admin(auth.uid()));

drop policy if exists "profiles self update" on public.profiles;
create policy "profiles self update" on public.profiles
  for update using (id = auth.uid()) with check (id = auth.uid());

-- identity_profiles: owner only (+ reviewers)
drop policy if exists "identity owner read" on public.identity_profiles;
create policy "identity owner read" on public.identity_profiles
  for select using (user_id = auth.uid() or public.is_admin(auth.uid()));

drop policy if exists "identity owner insert" on public.identity_profiles;
create policy "identity owner insert" on public.identity_profiles
  for insert with check (user_id = auth.uid());

drop policy if exists "identity owner update" on public.identity_profiles;
create policy "identity owner update" on public.identity_profiles
  for update using (user_id = auth.uid()) with check (user_id = auth.uid());

-- admin tables
drop policy if exists "admin roles readable" on public.admin_roles;
create policy "admin roles readable" on public.admin_roles
  for select using (user_id = auth.uid() or public.is_admin(auth.uid()));

drop policy if exists "admin permissions readable" on public.admin_permissions;
create policy "admin permissions readable" on public.admin_permissions
  for select using (auth.uid() is not null);

-- verification requests
drop policy if exists "verification own read" on public.verification_requests;
create policy "verification own read" on public.verification_requests
  for select using (user_id = auth.uid() or public.is_admin(auth.uid()));

drop policy if exists "verification admin update" on public.verification_requests;
create policy "verification admin update" on public.verification_requests
  for update using (public.is_admin(auth.uid())) with check (public.is_admin(auth.uid()));

drop policy if exists "challenge own read" on public.verification_challenges;
create policy "challenge own read" on public.verification_challenges
  for select using (user_id = auth.uid() or public.is_admin(auth.uid()));

drop policy if exists "documents own read" on public.verification_documents;
create policy "documents own read" on public.verification_documents
  for select using (user_id = auth.uid() or public.has_admin_role(auth.uid(), array['super_admin','verification_reviewer']));

drop policy if exists "videos own read" on public.verification_videos;
create policy "videos own read" on public.verification_videos
  for select using (user_id = auth.uid() or public.has_admin_role(auth.uid(), array['super_admin','verification_reviewer']));

drop policy if exists "history own read" on public.verification_history;
create policy "history own read" on public.verification_history
  for select using (
    public.is_admin(auth.uid())
    or exists (select 1 from public.verification_requests r where r.id = request_id and r.user_id = auth.uid())
  );

-- templates: public read for authenticated users, admin write
drop policy if exists "templates readable" on public.contract_templates;
create policy "templates readable" on public.contract_templates
  for select using (is_active or public.is_admin(auth.uid()));

drop policy if exists "templates admin write" on public.contract_templates;
create policy "templates admin write" on public.contract_templates
  for all using (public.has_admin_role(auth.uid(), array['super_admin','support_admin']))
  with check (public.has_admin_role(auth.uid(), array['super_admin','support_admin']));

drop policy if exists "template versions readable" on public.contract_template_versions;
create policy "template versions readable" on public.contract_template_versions
  for select using (auth.uid() is not null);

drop policy if exists "template versions admin write" on public.contract_template_versions;
create policy "template versions admin write" on public.contract_template_versions
  for all using (public.has_admin_role(auth.uid(), array['super_admin']))
  with check (public.has_admin_role(auth.uid(), array['super_admin']));

-- contracts
drop policy if exists "contracts readable" on public.contracts;
create policy "contracts readable" on public.contracts
  for select using (public.can_access_contract(id, auth.uid()));

drop policy if exists "contracts admin update" on public.contracts;
create policy "contracts admin update" on public.contracts
  for update using (public.is_admin(auth.uid())) with check (public.is_admin(auth.uid()));

drop policy if exists "contract versions readable" on public.contract_versions;
create policy "contract versions readable" on public.contract_versions
  for select using (public.can_access_contract(contract_id, auth.uid()));

drop policy if exists "contract parties readable" on public.contract_parties;
create policy "contract parties readable" on public.contract_parties
  for select using (public.can_access_contract(contract_id, auth.uid()));

drop policy if exists "contract invitations readable" on public.contract_invitations;
create policy "contract invitations readable" on public.contract_invitations
  for select using (public.can_access_contract(contract_id, auth.uid()));

drop policy if exists "contract signatures readable" on public.contract_signatures;
create policy "contract signatures readable" on public.contract_signatures
  for select using (public.can_access_contract(contract_id, auth.uid()));

drop policy if exists "contract events readable" on public.contract_events;
create policy "contract events readable" on public.contract_events
  for select using (public.can_access_contract(contract_id, auth.uid()));

-- notifications: own rows
drop policy if exists "notifications own read" on public.notifications;
create policy "notifications own read" on public.notifications
  for select using (user_id = auth.uid());

drop policy if exists "notifications own update" on public.notifications;
create policy "notifications own update" on public.notifications
  for update using (user_id = auth.uid()) with check (user_id = auth.uid());

-- audit logs: admins only
drop policy if exists "audit admin read" on public.audit_logs;
create policy "audit admin read" on public.audit_logs
  for select using (public.is_admin(auth.uid()));

-- settings
drop policy if exists "settings readable" on public.app_settings;
create policy "settings readable" on public.app_settings
  for select using (auth.uid() is not null);

drop policy if exists "settings admin write" on public.app_settings;
create policy "settings admin write" on public.app_settings
  for all using (public.has_admin_role(auth.uid(), array['super_admin']))
  with check (public.has_admin_role(auth.uid(), array['super_admin']));

-- ----------------------------------------------------------------------------
-- Private storage buckets
-- ----------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit)
values
  ('identity-documents', 'identity-documents', false, 10485760),
  ('verification-videos', 'verification-videos', false, 52428800),
  ('finalized-contracts', 'finalized-contracts', false, 20971520)
on conflict (id) do update set public = false;

drop policy if exists "identity files owner" on storage.objects;
create policy "identity files owner" on storage.objects
  for all
  using (
    bucket_id = 'identity-documents'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'identity-documents'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "identity files reviewer read" on storage.objects;
create policy "identity files reviewer read" on storage.objects
  for select using (
    bucket_id = 'identity-documents'
    and public.has_admin_role(auth.uid(), array['super_admin','verification_reviewer'])
  );

drop policy if exists "video files owner" on storage.objects;
create policy "video files owner" on storage.objects
  for all
  using (bucket_id = 'verification-videos' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'verification-videos' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "video files reviewer read" on storage.objects;
create policy "video files reviewer read" on storage.objects
  for select using (
    bucket_id = 'verification-videos'
    and public.has_admin_role(auth.uid(), array['super_admin','verification_reviewer'])
  );

drop policy if exists "finalized contracts parties" on storage.objects;
create policy "finalized contracts parties" on storage.objects
  for all
  using (
    bucket_id = 'finalized-contracts'
    and public.can_access_contract(((storage.foldername(name))[1])::uuid, auth.uid())
  )
  with check (
    bucket_id = 'finalized-contracts'
    and public.can_access_contract(((storage.foldername(name))[1])::uuid, auth.uid())
  );

-- ----------------------------------------------------------------------------
-- Base data
-- ----------------------------------------------------------------------------
insert into public.admin_permissions (role, permission) values
  ('super_admin', 'verification.review'),
  ('super_admin', 'verification.decide'),
  ('super_admin', 'contract.manage'),
  ('super_admin', 'template.manage'),
  ('super_admin', 'admin.assign'),
  ('super_admin', 'audit.read'),
  ('super_admin', 'retention.manage'),
  ('verification_reviewer', 'verification.review'),
  ('verification_reviewer', 'verification.decide'),
  ('support_admin', 'contract.read'),
  ('support_admin', 'user.read')
on conflict do nothing;

insert into public.app_settings (key, value) values
  ('identity_retention_days', '180'::jsonb),
  ('invitation_ttl_hours', '72'::jsonb),
  ('signed_url_ttl_seconds', '300'::jsonb),
  ('consent_version', '"v1.0-1404"'::jsonb)
on conflict (key) do nothing;
