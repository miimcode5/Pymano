-- ============================================================================
-- PEYMANO | Admin login with mobile number + password
-- Migration: 20261205190400_admin_phone_login
--
-- No SMS provider is involved: the password is verified server-side with
-- bcrypt (pgcrypto) and only a correct password reveals the login identifier.
-- ============================================================================

alter table public.profiles add column if not exists login_phone text;
create unique index if not exists profiles_login_phone_key
  on public.profiles (login_phone) where login_phone is not null;

-- Normalises any Iranian mobile input to 98XXXXXXXXXX.
create or replace function public.normalize_phone(raw text)
returns text
language sql
immutable
as $$
  with d as (
    select regexp_replace(
      translate(coalesce(raw, ''), U&'\06f0\06f1\06f2\06f3\06f4\06f5\06f6\06f7\06f8\06f9', '0123456789'),
      '\D', '', 'g') as digits
  )
  select case
    when digits ~ '^09[0-9]{9}$'  then '98' || substr(digits, 2)
    when digits ~ '^9[0-9]{9}$'   then '98' || digits
    when digits ~ '^989[0-9]{9}$' then digits
    when digits ~ '^00989[0-9]{9}$' then substr(digits, 3)
    else null
  end
  from d;
$$;

-- Only a super admin may bind or clear the login phone of an admin account.
create or replace function public.admin_set_login_phone(p_user_id uuid, p_phone text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_uid uuid := auth.uid();
  v_phone text := public.normalize_phone(p_phone);
begin
  if not public.has_admin_role(v_uid, array['super_admin']) then
    raise exception 'فقط مدیر ارشد می‌تواند شماره ورود مدیران را تغییر دهد.';
  end if;
  if not exists (select 1 from public.admin_roles where user_id = p_user_id) then
    raise exception 'برای این کاربر ابتدا نقش مدیریتی ثبت کنید.';
  end if;
  if coalesce(trim(p_phone), '') <> '' and v_phone is null then
    raise exception 'شماره واردشده معتبر نیست. نمونه درست: ۰۹۱۲۱۲۳۴۵۶۷ یا +989121234567';
  end if;
  if v_phone is not null and exists (select 1 from public.profiles where login_phone = v_phone and id <> p_user_id) then
    raise exception 'این شماره قبلاً برای کاربر دیگری ثبت شده است.';
  end if;

  update public.profiles set login_phone = v_phone where id = p_user_id;

  insert into public.audit_logs (actor_id, actor_role, action, entity_type, entity_id, metadata)
  values (v_uid, 'super_admin', 'admin.login_phone_changed', 'user', p_user_id,
          jsonb_build_object('phone', encode(digest(coalesce(v_phone, ''), 'sha256'), 'hex'),
                             'cleared', v_phone is null));

  return jsonb_build_object('phone', v_phone);
end;
$$;

grant execute on function public.admin_set_login_phone(uuid, text) to authenticated;

-- Verifies phone + password before the client performs the real session login.
-- Returns {ok:false} instead of raising so the audit row is never rolled back.
create or replace function public.admin_phone_login(p_phone text, p_password text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_phone text := public.normalize_phone(p_phone);
  v_hash text;
  v_user record;
  v_failures int;
begin
  if coalesce(p_password, '') = '' then raise exception 'رمز عبور را وارد کنید.'; end if;
  if v_phone is null then raise exception 'شماره موبایل معتبر نیست. نمونه درست: ۰۹۱۲۱۲۳۴۵۶۷'; end if;

  v_hash := encode(digest(v_phone, 'sha256'), 'hex');

  select count(*) into v_failures
  from public.audit_logs
  where action = 'admin.phone_login_failed'
    and metadata->>'phone' = v_hash
    and created_at > now() - interval '10 minutes';

  if v_failures >= 5 then
    insert into public.audit_logs (action, entity_type, metadata)
    values ('admin.phone_login_blocked', 'admin_login', jsonb_build_object('phone', v_hash, 'at', now()));
    return jsonb_build_object('ok', false, 'error', 'rate_limited');
  end if;

  select p.id, p.email, au.encrypted_password, ar.role
    into v_user
  from public.profiles p
  join auth.users au on au.id = p.id
  join public.admin_roles ar on ar.user_id = p.id
  where p.login_phone = v_phone
  limit 1;

  if v_user.id is null
     or v_user.encrypted_password is null
     or crypt(p_password, v_user.encrypted_password) <> v_user.encrypted_password then
    insert into public.audit_logs (action, entity_type, metadata)
    values ('admin.phone_login_failed', 'admin_login',
            jsonb_build_object('phone', v_hash, 'at', now(),
                               'reason', case when v_user.id is null then 'unknown_phone' else 'bad_password' end));
    return jsonb_build_object('ok', false, 'error', 'invalid_credentials');
  end if;

  insert into public.audit_logs (actor_id, actor_role, action, entity_type, entity_id, metadata)
  values (v_user.id, v_user.role, 'admin.phone_login_verified', 'admin_login', v_user.id,
          jsonb_build_object('phone', v_hash, 'at', now()));

  return jsonb_build_object('ok', true, 'email', v_user.email, 'role', v_user.role);
end;
$$;

grant execute on function public.admin_phone_login(text, text) to anon, authenticated;
