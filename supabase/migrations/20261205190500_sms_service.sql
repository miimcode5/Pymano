-- ============================================================================
-- PEYMANO | SMS service (Kavenegar) — OTP + verified phone + contract alerts
-- Migration: 20261205190500_sms_service
--
-- The edge function `sms` is the only trusted caller of these helpers; every
-- SECURITY DEFINER function below is revoked from anon/authenticated and granted
-- to service_role only, so no browser can mint a code or read a recipient list.
-- ============================================================================

alter table public.profiles add column if not exists phone_verified_at timestamptz;

-- Canonical 98XXXXXXXXXX -> 09XXXXXXXXX for display inside the database.
create or replace function public.pretty_phone(raw text)
returns text
language sql
immutable
as $$
  select case
    when public.normalize_phone(raw) is null then null
    else '0' || substr(public.normalize_phone(raw), 3)
  end;
$$;

-- ---------------------------------------------------------------- OTP codes --
create table if not exists public.phone_otp_codes (
  id uuid primary key default gen_random_uuid(),
  phone text not null,
  purpose text not null check (purpose in ('admin_login', 'verify_phone')),
  user_id uuid references public.profiles (id) on delete cascade,
  code_hash text not null,
  attempts integer not null default 0,
  max_attempts integer not null default 5,
  expires_at timestamptz not null,
  consumed_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists phone_otp_codes_lookup_idx
  on public.phone_otp_codes (phone, purpose, created_at desc);

alter table public.phone_otp_codes enable row level security;
-- No policies on purpose: only the service role (edge function) may touch it.

-- ------------------------------------------------------------- SMS messages --
create table if not exists public.sms_messages (
  id uuid primary key default gen_random_uuid(),
  phone text not null,
  kind text not null check (kind in ('otp', 'notification')),
  purpose text,
  provider text not null default 'kavenegar',
  status text not null default 'queued' check (status in ('queued', 'sent', 'failed', 'skipped')),
  provider_message_id text,
  error text,
  user_id uuid,
  contract_id uuid,
  dedupe_key text,
  body_length integer,
  created_at timestamptz not null default now(),
  sent_at timestamptz
);

create unique index if not exists sms_messages_dedupe_idx
  on public.sms_messages (dedupe_key) where dedupe_key is not null;
create index if not exists sms_messages_created_idx on public.sms_messages (created_at desc);

alter table public.sms_messages enable row level security;

drop policy if exists "admins read sms log" on public.sms_messages;
create policy "admins read sms log" on public.sms_messages
  for select using (public.has_admin_role(auth.uid(), array['super_admin', 'support_admin', 'verification_reviewer']));

-- =========================================================== otp_create() ===
-- Creates a 6-digit code and returns it in plain text *only* to the caller,
-- because the caller is the edge function (service_role). Rate limits are
-- per phone + purpose and are enforced before a new row is written.
create or replace function public.otp_create(
  p_phone text,
  p_purpose text,
  p_user_id uuid default null
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_phone text := public.normalize_phone(p_phone);
  v_code text;
  v_user uuid;
  v_email text;
  v_recent int;
  v_daily int;
  v_id uuid;
begin
  if p_purpose not in ('admin_login', 'verify_phone') then
    return jsonb_build_object('ok', false, 'error', 'invalid_purpose');
  end if;
  if v_phone is null then
    return jsonb_build_object('ok', false, 'error', 'invalid_phone');
  end if;

  -- Who is this code for? (Admin login needs an admin with this login phone.)
  if p_purpose = 'admin_login' then
    select p.id, p.email into v_user, v_email
    from public.profiles p
    join public.admin_roles r on r.user_id = p.id
    where p.login_phone = v_phone
    limit 1;
  else
    if p_user_id is null then
      return jsonb_build_object('ok', false, 'error', 'no_user');
    end if;
    select p.id, p.email into v_user, v_email from public.profiles p where p.id = p_user_id;
    if v_user is null then
      return jsonb_build_object('ok', false, 'error', 'no_user');
    end if;
  end if;

  select count(*) into v_recent
  from public.phone_otp_codes
  where phone = v_phone and purpose = p_purpose and created_at > now() - interval '15 minutes';

  select count(*) into v_daily
  from public.phone_otp_codes
  where phone = v_phone and created_at > now() - interval '24 hours';

  if v_recent >= 3 or v_daily >= 10 then
    return jsonb_build_object('ok', false, 'error', 'too_many_requests',
                              'retry_after_seconds', 900 - extract(epoch from (now() - coalesce(
                                (select max(created_at) from public.phone_otp_codes
                                  where phone = v_phone and purpose = p_purpose
                                    and created_at > now() - interval '15 minutes'), now())))::int);
  end if;

  v_code := lpad((floor(random() * 1000000))::int::text, 6, '0');

  insert into public.phone_otp_codes (phone, purpose, user_id, code_hash, expires_at)
  values (v_phone, p_purpose, v_user, crypt(v_code, gen_salt('bf', 8)), now() + interval '5 minutes')
  returning id into v_id;

  return jsonb_build_object(
    'ok', true,
    'id', v_id,
    'code', v_code,
    'ttl_seconds', 300,
    'send', v_user is not null,   -- unknown phone: same response shape, nothing sent
    'user_id', v_user,
    'email', v_email
  );
end;
$$;

-- ============================================================ otp_check() ===
create or replace function public.otp_check(
  p_phone text,
  p_purpose text,
  p_code text
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_phone text := public.normalize_phone(p_phone);
  v_row public.phone_otp_codes;
  v_role text;
  v_email text;
begin
  if v_phone is null then return jsonb_build_object('ok', false, 'error', 'invalid_phone'); end if;
  if coalesce(trim(p_code), '') !~ '^[0-9]{6}$' then
    return jsonb_build_object('ok', false, 'error', 'invalid_code');
  end if;

  select * into v_row
  from public.phone_otp_codes
  where phone = v_phone and purpose = p_purpose and consumed_at is null
  order by created_at desc
  limit 1
  for update;

  if v_row.id is null then
    return jsonb_build_object('ok', false, 'error', 'no_code');
  end if;
  if v_row.expires_at < now() then
    update public.phone_otp_codes set consumed_at = now() where id = v_row.id;
    return jsonb_build_object('ok', false, 'error', 'expired');
  end if;
  if v_row.attempts >= v_row.max_attempts then
    update public.phone_otp_codes set consumed_at = now() where id = v_row.id;
    return jsonb_build_object('ok', false, 'error', 'too_many_attempts');
  end if;

  if crypt(p_code, v_row.code_hash) <> v_row.code_hash then
    update public.phone_otp_codes set attempts = attempts + 1 where id = v_row.id;
    return jsonb_build_object('ok', false, 'error', 'invalid_code',
                              'remaining', greatest(v_row.max_attempts - v_row.attempts - 1, 0));
  end if;

  update public.phone_otp_codes set consumed_at = now(), attempts = attempts + 1 where id = v_row.id;

  if p_purpose = 'verify_phone' and v_row.user_id is not null then
    update public.profiles
       set phone = public.pretty_phone(v_phone),
           phone_verified_at = now()
     where id = v_row.user_id;
  end if;

  if v_row.user_id is not null then
    select email into v_email from public.profiles where id = v_row.user_id;
    select role into v_role from public.admin_roles where user_id = v_row.user_id;
  end if;

  insert into public.audit_logs (actor_id, actor_role, action, entity_type, entity_id, metadata)
  values (v_row.user_id, v_role, 'sms.otp_verified', 'user', v_row.user_id,
          jsonb_build_object('purpose', p_purpose,
                             'phone', encode(digest(v_phone, 'sha256'), 'hex')));

  return jsonb_build_object('ok', true, 'user_id', v_row.user_id, 'email', v_email, 'role', v_role);
end;
$$;

-- ================================================== sms_contract_targets() ===
-- Recipients of a contract notification, and proof that the caller is a party
-- (or an admin) of that contract.
create or replace function public.sms_contract_targets(
  p_contract_id uuid,
  p_actor uuid,
  p_kind text
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_ref text;
  v_actor_name text;
  v_is_party boolean;
  v_is_admin boolean;
  v_targets jsonb;
begin
  select c.reference_code into v_ref from public.contracts c where c.id = p_contract_id;
  if v_ref is null then return jsonb_build_object('ok', false, 'error', 'not_found'); end if;

  select exists (
    select 1 from public.contract_parties cp
    where cp.contract_id = p_contract_id and cp.user_id = p_actor
  ) into v_is_party;

  select public.has_admin_role(p_actor, array['super_admin', 'support_admin']) into v_is_admin;

  if not v_is_party and not v_is_admin then
    return jsonb_build_object('ok', false, 'error', 'forbidden');
  end if;

  select coalesce(nullif(trim(concat_ws(' ', p.first_name, p.last_name)), ''), 'طرف قرارداد')
    into v_actor_name
  from public.profiles p where p.id = p_actor;

  select coalesce(jsonb_agg(jsonb_build_object(
           'phone', t.phone,
           'name', t.full_name,
           'role', t.role,
           'dedupe', 'contract:' || p_contract_id::text || ':' || p_kind || ':' || t.role
         )), '[]'::jsonb)
    into v_targets
  from (
    select distinct on (cp.role)
           public.normalize_phone(coalesce(cp.phone, pr.login_phone, pr.phone)) as phone,
           coalesce(nullif(trim(concat_ws(' ', pr.first_name, pr.last_name)), ''), nullif(cp.full_name, ''), 'طرف قرارداد') as full_name,
           cp.role
    from public.contract_parties cp
    left join public.profiles pr on pr.id = cp.user_id
    where cp.contract_id = p_contract_id
      and (cp.user_id is distinct from p_actor)
    order by cp.role
  ) t
  where t.phone is not null;

  return jsonb_build_object('ok', true, 'reference', v_ref, 'actor_name', v_actor_name, 'targets', v_targets);
end;
$$;

-- ------------------------------------------------------------------ grants --
revoke all on function public.otp_create(text, text, uuid) from public, anon, authenticated;
revoke all on function public.otp_check(text, text, text) from public, anon, authenticated;
revoke all on function public.sms_contract_targets(uuid, uuid, text) from public, anon, authenticated;
grant execute on function public.otp_create(text, text, uuid) to service_role;
grant execute on function public.otp_check(text, text, text) to service_role;
grant execute on function public.sms_contract_targets(uuid, uuid, text) to service_role;

revoke all on table public.phone_otp_codes from anon, authenticated;
grant all on table public.phone_otp_codes to service_role;
revoke all on table public.sms_messages from anon, authenticated;
grant select, insert, update on table public.sms_messages to service_role;
