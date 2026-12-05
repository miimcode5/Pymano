-- ============================================================================
-- PEYMANO | Signed consent declaration + admin gate bootstrap helper
-- Migration: 20261205190300_signed_declaration_and_admin_gate
--
-- The signer must now accept an explicit sentence built from their own name
-- and the contract reference code:
--
--   اینجانب <نام> تأیید می‌کنم که تمامی بندهای قرارداد با کد <کد سند>
--   را خوانده‌ام و با آن موافقت می‌کنم.
--
-- The server rebuilds that sentence and stores it (plus the typed name) on the
-- signature row, so the consent cannot be forged or rewritten from the client.
-- ============================================================================

alter table public.contract_signatures
  add column if not exists declared_name text,
  add column if not exists declaration_text text,
  add column if not exists declaration_version text;

-- Persian/Arabic letter unification so a typed name can be compared safely.
create or replace function public.normalize_name(raw text)
returns text
language sql
immutable
as $$
  select nullif(regexp_replace(
    translate(
      replace(replace(coalesce(raw, ''), U&'\200c', ''), U&'\00a0', ' '),
      U&'\064a\0643\0629\200f', U&'\06cc\06a9\0647'
    ),
    '[\s\u064b-\u065f.\-\u060c]', '', 'g'
  ), '');
$$;

create or replace function public.admin_exists()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.admin_roles);
$$;

grant execute on function public.admin_exists() to anon, authenticated;

-- Replace the 3-argument signer with the declaration-aware version.
drop function if exists public.contract_sign(uuid, uuid, text);

create or replace function public.contract_sign(
  p_contract_id uuid,
  p_version_id uuid,
  p_consent_version text,
  p_declared_name text
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_uid uuid := auth.uid();
  v_role text;
  v_version record;
  v_all_approved boolean;
  v_sig_count int;
  v_hash text;
  v_now timestamptz := now();
  v_names text[];
  v_party_name text;
  v_ref text;
  v_declaration text;
  v_name_ok boolean := false;
begin
  if v_uid is null then raise exception 'دسترسی غیرمجاز.'; end if;

  select role into v_role from public.contract_parties where contract_id = p_contract_id and user_id = v_uid;
  if v_role is null then raise exception 'شما طرف این قرارداد نیستید.'; end if;

  select reference_code into v_ref from public.contracts where id = p_contract_id;

  select * into v_version from public.contract_versions where id = p_version_id and contract_id = p_contract_id;
  if v_version.id is null then raise exception 'نسخه قرارداد پیدا نشد.'; end if;
  if v_version.is_locked then raise exception 'این نسخه قبلاً نهایی شده است.'; end if;
  if v_version.version <> (select current_version from public.contracts where id = p_contract_id) then
    raise exception 'فقط نسخه جاری قابل تأیید است.';
  end if;

  select bool_and(public.identity_approved(cp.user_id)) into v_all_approved
  from public.contract_parties cp where cp.contract_id = p_contract_id and cp.user_id is not null;
  if not coalesce(v_all_approved, false)
     or (select count(*) from public.contract_parties where contract_id = p_contract_id and user_id is not null) < 2 then
    raise exception 'تا زمان تأیید هویت هر دو طرف، امکان تأیید نهایی وجود ندارد.';
  end if;

  if exists (select 1 from public.contract_signatures where contract_version_id = p_version_id and signer_id = v_uid) then
    raise exception 'شما این نسخه را قبلاً تأیید کرده‌اید.';
  end if;

  select array_remove(array[
      nullif(trim(cp.full_name), ''),
      nullif(trim(coalesce(pr.first_name, '') || ' ' || coalesce(pr.last_name, '')), ''),
      nullif(trim(coalesce(ip.legal_first_name, '') || ' ' || coalesce(ip.legal_last_name, '')), '')
    ], null)
    into v_names
  from public.contract_parties cp
  left join public.profiles pr on pr.id = cp.user_id
  left join public.identity_profiles ip on ip.user_id = cp.user_id
  where cp.contract_id = p_contract_id and cp.user_id = v_uid;

  v_party_name := coalesce(v_names[1], 'طرف قرارداد');

  v_declaration := 'اینجانب ' || v_party_name || ' تأیید می‌کنم که تمامی بندهای قرارداد با کد ' || v_ref ||
                   ' را خوانده‌ام و با آن موافقت می‌کنم.';

  if coalesce(public.normalize_name(p_declared_name), '') = '' then
    raise exception 'برای ثبت تأیید، نام و نام خانوادگی خود را دقیقاً وارد کنید.';
  end if;

  select exists (
    select 1 from unnest(coalesce(v_names, array[]::text[])) as n
    where public.normalize_name(n) = public.normalize_name(p_declared_name)
  ) into v_name_ok;

  if not v_name_ok then
    raise exception 'نام واردشده با نام ثبت‌شده شما مطابقت ندارد. همان نامی را وارد کنید که در قرارداد/پروفایل شما ثبت شده است.';
  end if;

  v_hash := coalesce(v_version.sha256, encode(digest(v_version.payload::text, 'sha256'), 'hex'));

  insert into public.contract_signatures (
    contract_id, contract_version_id, contract_version, signer_id, party_role,
    document_hash, consent_version, auth_context, user_agent, signed_at,
    declared_name, declaration_text, declaration_version
  ) values (
    p_contract_id, p_version_id, v_version.version, v_uid, v_role, v_hash,
    coalesce(nullif(p_consent_version, ''), 'v2.0-1404'),
    jsonb_build_object('method', 'authenticated_session', 'server_time', v_now, 'declared_name', trim(p_declared_name)),
    nullif(current_setting('request.headers', true), '')::jsonb->>'user-agent', v_now,
    trim(p_declared_name), v_declaration, 'v2.0-1404'
  );

  select count(*) into v_sig_count from public.contract_signatures where contract_version_id = p_version_id;

  if v_sig_count >= 2 then
    update public.contract_versions set is_locked = true where id = p_version_id;
    update public.contracts set status = 'completed', completed_at = v_now where id = p_contract_id;

    insert into public.contract_events (contract_id, actor_id, event_type, message)
    values (p_contract_id, v_uid, 'contract_completed', 'نسخه نهایی توسط هر دو طرف تأیید و غیرقابل تغییر شد.');

    insert into public.notifications (user_id, type, title, body, link, severity)
    select cp.user_id, 'contract_completed', 'قرارداد نهایی شد',
           'هر دو طرف همان نسخه را تأیید کردند. اکنون می‌توانید سند نهایی را دریافت کنید.',
           '/contracts/' || p_contract_id, 'success'
    from public.contract_parties cp
    where cp.contract_id = p_contract_id and cp.user_id is not null;
  else
    insert into public.contract_events (contract_id, actor_id, event_type, message)
    values (p_contract_id, v_uid, 'signature_added', 'یکی از طرفین نسخه نهایی را تأیید کرد.');
  end if;

  insert into public.audit_logs (actor_id, action, entity_type, entity_id, metadata)
  values (v_uid, 'contract.signed', 'contract', p_contract_id,
          jsonb_build_object('version', v_version.version, 'role', v_role, 'hash', v_hash,
                             'declared_name', trim(p_declared_name), 'declaration_version', 'v2.0-1404'));

  return jsonb_build_object(
    'signed', true,
    'completed', v_sig_count >= 2,
    'signed_at', v_now,
    'hash', v_hash,
    'declaration', v_declaration,
    'declared_name', trim(p_declared_name)
  );
end;
$$;

grant execute on function public.contract_sign(uuid, uuid, text, text) to authenticated;
