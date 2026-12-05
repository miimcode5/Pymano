-- ============================================================================
-- PEYMANO | Business functions (RPC) and initial template seed
-- Migration: 20261205190100_business_functions_and_seed
-- ============================================================================

-- ----------------------------------------------------------------------------
-- Contracts
-- ----------------------------------------------------------------------------
create or replace function public.contract_create(p_template_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_uid uuid := auth.uid();
  v_contract_id uuid;
  v_version_id uuid;
  v_title text;
  v_name text;
  v_email text;
begin
  if v_uid is null then raise exception 'برای ساخت قرارداد باید وارد شوید.'; end if;

  select coalesce(title, 'قرارداد سفارشی') into v_title
  from public.contract_templates where id = p_template_id;
  v_title := coalesce(v_title, 'قرارداد سفارشی');

  insert into public.contracts (template_id, created_by, title, status)
  values (p_template_id, v_uid, v_title, 'draft')
  returning id into v_contract_id;

  select
    coalesce(
      nullif(trim(coalesce(ip.legal_first_name, '') || ' ' || coalesce(ip.legal_last_name, '')), ''),
      nullif(trim(coalesce(p.first_name, '') || ' ' || coalesce(p.last_name, '')), ''),
      p.email
    ),
    p.email
  into v_name, v_email
  from public.profiles p
  left join public.identity_profiles ip on ip.user_id = p.id
  where p.id = v_uid;

  insert into public.contract_parties (contract_id, user_id, role, full_name, email, joined_at)
  values (v_contract_id, v_uid, 'first_party', coalesce(v_name, ''), v_email, now());

  insert into public.contract_versions (contract_id, version, payload, created_by)
  values (v_contract_id, 1, '{}'::jsonb, v_uid)
  returning id into v_version_id;

  insert into public.contract_events (contract_id, actor_id, event_type, message)
  values (v_contract_id, v_uid, 'contract_created', 'پیش‌نویس قرارداد ایجاد شد.');

  return jsonb_build_object('contract_id', v_contract_id, 'version_id', v_version_id, 'version', 1);
end;
$$;

create or replace function public.contract_save_draft(
  p_contract_id uuid,
  p_payload jsonb,
  p_title text default null,
  p_amount numeric default null
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_uid uuid := auth.uid();
  v_status text;
  v_version int;
  v_saved timestamptz;
begin
  if v_uid is null then raise exception 'دسترسی غیرمجاز.'; end if;

  select status, current_version into v_status, v_version
  from public.contracts
  where id = p_contract_id and created_by = v_uid;

  if v_status is null then raise exception 'قرارداد پیدا نشد.'; end if;
  if v_status <> 'draft' then raise exception 'این قرارداد ارسال شده و قابل ویرایش نیست.'; end if;

  update public.contracts
  set
    title = coalesce(nullif(trim(p_title), ''), title),
    amount = p_amount,
    currency = coalesce(p_payload->'financial'->>'currency', currency)
  where id = p_contract_id;

  update public.contract_versions
  set payload = p_payload,
      sha256 = encode(digest(p_payload::text, 'sha256'), 'hex')
  where contract_id = p_contract_id and version = v_version and is_locked = false;

  v_saved := now();
  return jsonb_build_object('version', v_version, 'saved_at', v_saved);
end;
$$;

create or replace function public.contract_submit(p_contract_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_uid uuid := auth.uid();
  v_status text;
  v_approved1 boolean;
  v_second uuid;
  v_approved2 boolean;
  v_new_status text;
begin
  if v_uid is null then raise exception 'دسترسی غیرمجاز.'; end if;

  select status into v_status from public.contracts
  where id = p_contract_id and created_by = v_uid;
  if v_status is null then raise exception 'قرارداد پیدا نشد.'; end if;
  if v_status not in ('draft', 'in_review') then raise exception 'این قرارداد قبلاً ارسال شده است.'; end if;

  v_approved1 := public.identity_approved(v_uid);
  select user_id into v_second from public.contract_parties
  where contract_id = p_contract_id and role = 'second_party' and user_id is not null;
  v_approved2 := v_second is not null and public.identity_approved(v_second);

  v_new_status := case
    when not v_approved1 then 'in_review'
    when v_second is null then 'awaiting_second_party'
    when not v_approved2 then 'awaiting_second_party'
    else 'awaiting_signature'
  end;

  update public.contracts
  set status = v_new_status,
      submitted_at = coalesce(submitted_at, now())
  where id = p_contract_id;

  insert into public.contract_events (contract_id, actor_id, event_type, message)
  values (p_contract_id, v_uid, 'contract_submitted', 'قرارداد ثبت شد و در انتظار احراز هویت طرف اول است.');

  return jsonb_build_object('status', v_new_status);
end;
$$;

create or replace function public.contract_invite(
  p_contract_id uuid,
  p_email text,
  p_full_name text,
  p_expires_hours int default 72
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_uid uuid := auth.uid();
  v_token text;
  v_hash text;
  v_expires timestamptz;
  v_invitation_id uuid;
  v_status text;
  v_second_user uuid;
begin
  if v_uid is null then raise exception 'دسترسی غیرمجاز.'; end if;
  if not exists (
    select 1 from public.contract_parties
    where contract_id = p_contract_id and role = 'first_party' and user_id = v_uid
  ) then
    raise exception 'فقط طرف اول می‌تواند طرف دوم را دعوت کند.';
  end if;
  if not public.identity_approved(v_uid) then
    raise exception 'برای دعوت طرف دوم، احراز هویت شما باید تأیید شده باشد.';
  end if;

  select status into v_status from public.contracts where id = p_contract_id;
  if v_status in ('completed', 'cancelled') then
    raise exception 'برای این قرارداد امکان دعوت وجود ندارد.';
  end if;

  select user_id into v_second_user from public.contract_parties
  where contract_id = p_contract_id and role = 'second_party';
  if v_second_user is not null then
    raise exception 'طرف دوم قبلاً به این قرارداد پیوسته است.';
  end if;

  v_token := encode(gen_random_bytes(24), 'hex');
  v_hash := encode(digest(v_token, 'sha256'), 'hex');
  v_expires := now() + make_interval(hours => greatest(1, least(coalesce(p_expires_hours, 72), 720)));

  insert into public.contract_invitations (contract_id, party_role, email, token_hash, expires_at, created_by)
  values (p_contract_id, 'second_party', nullif(trim(p_email), ''), v_hash, v_expires, v_uid)
  returning id into v_invitation_id;

  insert into public.contract_parties (contract_id, role, full_name, email)
  values (p_contract_id, 'second_party', coalesce(nullif(trim(p_full_name), ''), ''), nullif(trim(p_email), ''))
  on conflict (contract_id, role) do update
    set full_name = coalesce(nullif(trim(excluded.full_name), ''), public.contract_parties.full_name),
        email = coalesce(excluded.email, public.contract_parties.email);

  if v_status in ('in_review', 'draft') then
    update public.contracts set status = 'awaiting_second_party' where id = p_contract_id;
  end if;

  insert into public.contract_events (contract_id, actor_id, event_type, message)
  values (p_contract_id, v_uid, 'invitation_created', 'لینک دعوت طرف دوم ساخته شد.');

  insert into public.audit_logs (actor_id, action, entity_type, entity_id, metadata)
  values (v_uid, 'invitation.created', 'contract', p_contract_id, jsonb_build_object('email', p_email));

  return jsonb_build_object('token', v_token, 'expires_at', v_expires, 'invitation_id', v_invitation_id);
end;
$$;

create or replace function public.contract_revoke_invitation(p_invitation_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_uid uuid := auth.uid();
  v_contract uuid;
begin
  select contract_id into v_contract from public.contract_invitations where id = p_invitation_id;
  if v_contract is null then raise exception 'دعوت‌نامه پیدا نشد.'; end if;
  if not exists (
    select 1 from public.contract_parties
    where contract_id = v_contract and role = 'first_party' and user_id = v_uid
  ) and not public.is_admin(v_uid) then
    raise exception 'دسترسی غیرمجاز.';
  end if;

  update public.contract_invitations
  set revoked_at = now()
  where id = p_invitation_id and used_at is null and revoked_at is null;

  insert into public.audit_logs (actor_id, action, entity_type, entity_id)
  values (v_uid, 'invitation.revoked', 'contract_invitation', p_invitation_id);

  return jsonb_build_object('ok', true);
end;
$$;

create or replace function public.invitation_preview(p_token text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_hash text := encode(digest(coalesce(p_token, ''), 'sha256'), 'hex');
  v_inv record;
  v_title text;
  v_inviter text;
begin
  select * into v_inv from public.contract_invitations where token_hash = v_hash;
  if v_inv.id is null then
    return jsonb_build_object('valid', false, 'reason', 'not_found');
  end if;

  select c.title into v_title from public.contracts c where c.id = v_inv.contract_id;
  select coalesce(nullif(p.full_name, ''), pr.email) into v_inviter
  from public.contract_parties p
  left join public.profiles pr on pr.id = p.user_id
  where p.contract_id = v_inv.contract_id and p.role = 'first_party';

  if v_inv.revoked_at is not null then
    return jsonb_build_object('valid', false, 'reason', 'revoked', 'contract_title', v_title);
  end if;
  if v_inv.used_at is not null then
    return jsonb_build_object('valid', false, 'reason', 'used', 'contract_title', v_title);
  end if;
  if v_inv.expires_at < now() then
    return jsonb_build_object('valid', false, 'reason', 'expired', 'contract_title', v_title);
  end if;

  return jsonb_build_object(
    'valid', true,
    'contract_id', v_inv.contract_id,
    'contract_title', coalesce(v_title, 'قرارداد'),
    'inviter', coalesce(v_inviter, 'طرف اول'),
    'party_role', 'second_party',
    'expires_at', v_inv.expires_at
  );
end;
$$;

create or replace function public.contract_accept_invitation(p_token text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_uid uuid := auth.uid();
  v_hash text := encode(digest(coalesce(p_token, ''), 'sha256'), 'hex');
  v_inv record;
  v_creator uuid;
  v_status text;
  v_new_status text;
  v_approved1 boolean;
  v_approved2 boolean;
begin
  if v_uid is null then raise exception 'برای پیوستن باید وارد شوید.'; end if;

  select * into v_inv from public.contract_invitations where token_hash = v_hash for update;
  if v_inv.id is null then raise exception 'لینک دعوت معتبر نیست.'; end if;
  if v_inv.revoked_at is not null then raise exception 'این دعوت‌نامه لغو شده است.'; end if;
  if v_inv.used_at is not null then raise exception 'این لینک قبلاً استفاده شده است.'; end if;
  if v_inv.expires_at < now() then raise exception 'مهلت این دعوت‌نامه به پایان رسیده است.'; end if;

  select created_by, status into v_creator, v_status from public.contracts where id = v_inv.contract_id;
  if v_creator = v_uid then raise exception 'شما طرف اول این قرارداد هستید.'; end if;

  if exists (
    select 1 from public.contract_parties
    where contract_id = v_inv.contract_id and role = 'second_party' and user_id is not null and user_id <> v_uid
  ) then
    raise exception 'طرف دوم دیگری به این قرارداد پیوسته است.';
  end if;

  update public.contract_parties
  set user_id = v_uid,
      joined_at = now(),
      email = coalesce(public.contract_parties.email, (select email from public.profiles where id = v_uid))
  where contract_id = v_inv.contract_id and role = 'second_party';

  update public.contract_invitations
  set used_at = now(), used_by = v_uid
  where id = v_inv.id;

  v_approved1 := public.identity_approved(v_creator);
  v_approved2 := public.identity_approved(v_uid);
  v_new_status := case when v_approved1 and v_approved2 then 'awaiting_signature' else 'awaiting_second_party' end;

  if v_status not in ('completed', 'cancelled') then
    update public.contracts set status = v_new_status where id = v_inv.contract_id;
  end if;

  insert into public.contract_events (contract_id, actor_id, event_type, message)
  values (v_inv.contract_id, v_uid, 'invitation_accepted', 'طرف دوم به قرارداد پیوست.');

  insert into public.notifications (user_id, type, title, body, link, severity)
  values (
    v_creator, 'invitation_accepted', 'طرف دوم به قرارداد پیوست',
    'طرف دوم دعوت شما را پذیرفت و باید احراز هویت خود را کامل کند.',
    '/contracts/' || v_inv.contract_id, 'success'
  );

  return jsonb_build_object('contract_id', v_inv.contract_id);
end;
$$;

create or replace function public.contract_party_status(p_contract_id uuid)
returns table (user_id uuid, role text, identity_status text)
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  if not public.can_access_contract(p_contract_id, auth.uid()) then
    raise exception 'دسترسی غیرمجاز.';
  end if;
  return query
    select cp.user_id, cp.role, coalesce(pr.identity_status, 'not_started')
    from public.contract_parties cp
    left join public.profiles pr on pr.id = cp.user_id
    where cp.contract_id = p_contract_id;
end;
$$;

create or replace function public.contract_sign(
  p_contract_id uuid,
  p_version_id uuid,
  p_consent_version text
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
begin
  if v_uid is null then raise exception 'دسترسی غیرمجاز.'; end if;

  select role into v_role from public.contract_parties
  where contract_id = p_contract_id and user_id = v_uid;
  if v_role is null then raise exception 'شما طرف این قرارداد نیستید.'; end if;

  select * into v_version from public.contract_versions
  where id = p_version_id and contract_id = p_contract_id;
  if v_version.id is null then raise exception 'نسخه قرارداد پیدا نشد.'; end if;
  if v_version.is_locked then raise exception 'این نسخه قبلاً نهایی شده است.'; end if;
  if v_version.version <> (select current_version from public.contracts where id = p_contract_id) then
    raise exception 'فقط نسخه جاری قابل تأیید است.';
  end if;

  select bool_and(public.identity_approved(cp.user_id))
  into v_all_approved
  from public.contract_parties cp
  where cp.contract_id = p_contract_id and cp.user_id is not null;

  if not coalesce(v_all_approved, false) or (
    select count(*) from public.contract_parties where contract_id = p_contract_id and user_id is not null
  ) < 2 then
    raise exception 'تا زمان تأیید هویت هر دو طرف، امکان تأیید نهایی وجود ندارد.';
  end if;

  if exists (
    select 1 from public.contract_signatures
    where contract_version_id = p_version_id and signer_id = v_uid
  ) then
    raise exception 'شما این نسخه را قبلاً تأیید کرده‌اید.';
  end if;

  v_hash := coalesce(v_version.sha256, encode(digest(v_version.payload::text, 'sha256'), 'hex'));

  insert into public.contract_signatures (
    contract_id, contract_version_id, contract_version, signer_id, party_role,
    document_hash, consent_version, auth_context, user_agent, signed_at
  ) values (
    p_contract_id, p_version_id, v_version.version, v_uid, v_role,
    v_hash, coalesce(nullif(p_consent_version, ''), 'v1.0-1404'),
    jsonb_build_object('method', 'authenticated_session', 'server_time', v_now),
    current_setting('request.headers', true)::jsonb->>'user-agent',
    v_now
  );

  select count(*) into v_sig_count from public.contract_signatures where contract_version_id = p_version_id;

  if v_sig_count >= 2 then
    update public.contract_versions set is_locked = true where id = p_version_id;
    update public.contracts
    set status = 'completed', completed_at = v_now
    where id = p_contract_id;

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
          jsonb_build_object('version', v_version.version, 'role', v_role, 'hash', v_hash));

  return jsonb_build_object(
    'signed', true,
    'completed', v_sig_count >= 2,
    'signed_at', v_now,
    'hash', v_hash
  );
end;
$$;

-- ----------------------------------------------------------------------------
-- Verification workflow
-- ----------------------------------------------------------------------------
create or replace function public.verification_start()
returns public.verification_requests
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_uid uuid := auth.uid();
  v_req public.verification_requests;
  v_identity public.identity_profiles;
begin
  if v_uid is null then raise exception 'دسترسی غیرمجاز.'; end if;

  select * into v_req from public.verification_requests
  where user_id = v_uid and status in ('waiting_for_submission', 'submitted', 'under_review', 'approved')
  order by created_at desc limit 1;

  if v_req.id is not null then
    return v_req;
  end if;

  select * into v_identity from public.identity_profiles where user_id = v_uid;

  insert into public.verification_requests (user_id, status)
  values (
    v_uid,
    case
      when v_identity.user_id is null or v_identity.consent_at is null or v_identity.birth_date is null
        then 'profile_incomplete'
      else 'waiting_for_submission'
    end
  )
  returning * into v_req;

  update public.profiles set identity_status = v_req.status where id = v_uid;

  insert into public.verification_history (request_id, actor_id, action, to_status)
  values (v_req.id, v_uid, 'created', v_req.status);

  return v_req;
end;
$$;

create or replace function public.verification_new_challenge(p_request_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_uid uuid := auth.uid();
  v_req public.verification_requests;
  v_words text[] := array['قرارداد','پیمانو','اعتماد','همکاری','امضا','شفافیت','تعهد','حرفه‌ای','دقیق','روشن'];
  v_phrase text;
  v_id uuid;
  v_expires timestamptz := now() + interval '15 minutes';
begin
  select * into v_req from public.verification_requests where id = p_request_id and user_id = v_uid;
  if v_req.id is null then raise exception 'درخواست پیدا نشد.'; end if;
  if v_req.status in ('approved', 'under_review', 'submitted') then
    raise exception 'این درخواست در وضعیت قابل ویرایش نیست.';
  end if;

  v_phrase := v_words[1 + floor(random() * array_length(v_words, 1))::int] || ' ' ||
              v_words[1 + floor(random() * array_length(v_words, 1))::int] || ' ' ||
              (1000 + floor(random() * 9000))::int::text || ' ' ||
              v_words[1 + floor(random() * array_length(v_words, 1))::int];

  insert into public.verification_challenges (request_id, user_id, phrase, expires_at)
  values (p_request_id, v_uid, v_phrase, v_expires)
  returning id into v_id;

  return jsonb_build_object('id', v_id, 'phrase', v_phrase, 'expires_at', v_expires);
end;
$$;

create or replace function public.verification_submit(
  p_request_id uuid,
  p_challenge_id uuid,
  p_documents jsonb,
  p_video jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_uid uuid := auth.uid();
  v_req public.verification_requests;
  v_challenge public.verification_challenges;
  v_admin record;
  v_ref text;
begin
  if v_uid is null then raise exception 'دسترسی غیرمجاز.'; end if;

  select * into v_req from public.verification_requests where id = p_request_id and user_id = v_uid for update;
  if v_req.id is null then raise exception 'درخواست پیدا نشد.'; end if;
  if v_req.status in ('approved') then raise exception 'هویت شما قبلاً تأیید شده است.'; end if;
  if v_req.status in ('submitted', 'under_review') then raise exception 'این درخواست در حال بررسی است.'; end if;

  select * into v_challenge from public.verification_challenges
  where id = p_challenge_id and request_id = p_request_id and user_id = v_uid;
  if v_challenge.id is null then raise exception 'عبارت تأیید معتبر نیست.'; end if;
  if v_challenge.used_at is not null then raise exception 'این عبارت قبلاً استفاده شده است.'; end if;
  if v_challenge.expires_at < now() then raise exception 'مدت اعتبار عبارت تأیید به پایان رسیده است.'; end if;

  if p_documents is null or jsonb_typeof(p_documents) <> 'array' or jsonb_array_length(p_documents) = 0 then
    raise exception 'بارگذاری حداقل یک مدرک شناسایی الزامی است.';
  end if;
  if p_video is null or coalesce(p_video->>'path', '') = '' then
    raise exception 'ارسال ویدیوی تأیید هویت الزامی است.';
  end if;

  insert into public.verification_documents (request_id, user_id, kind, storage_path, mime_type, size_bytes, sha256)
  select p_request_id, v_uid,
         coalesce(doc->>'kind', 'front'),
         doc->>'path',
         doc->>'mime',
         nullif(doc->>'size', '')::bigint,
         doc->>'hash'
  from jsonb_array_elements(p_documents) as doc;

  insert into public.verification_videos (request_id, user_id, challenge_id, storage_path, mime_type, size_bytes, duration_seconds)
  values (
    p_request_id, v_uid, p_challenge_id,
    p_video->>'path', p_video->>'mime',
    nullif(p_video->>'size', '')::bigint,
    nullif(p_video->>'duration', '')::int
  );

  update public.verification_challenges set used_at = now() where id = p_challenge_id;

  update public.verification_requests
  set status = 'under_review', submitted_at = now(), decision_reason = null
  where id = p_request_id
  returning reference_code into v_ref;

  update public.profiles set identity_status = 'under_review' where id = v_uid;

  insert into public.verification_history (request_id, actor_id, action, from_status, to_status)
  values (p_request_id, v_uid, 'submitted', v_req.status, 'under_review');

  insert into public.notifications (user_id, type, title, body, link, severity)
  select ar.user_id, 'verification_submitted', 'درخواست احراز هویت جدید',
         'درخواست جدیدی برای بررسی ارسال شد.', '/admin/verifications', 'warning'
  from public.admin_roles ar;

  insert into public.notifications (user_id, type, title, body, link, severity)
  values (v_uid, 'verification_submitted_ack', 'درخواست احراز هویت ثبت شد',
          'شماره پیگیری: ' || v_ref || ' — نتیجه از طریق اعلان‌ها اعلام می‌شود.',
          '/verification', 'info');

  insert into public.audit_logs (actor_id, action, entity_type, entity_id, metadata)
  values (v_uid, 'verification.submitted', 'verification_request', p_request_id,
          jsonb_build_object('reference', v_ref));

  return jsonb_build_object('reference_code', v_ref, 'status', 'under_review');
end;
$$;

create or replace function public.admin_verification_review(
  p_request_id uuid,
  p_decision text,
  p_reason text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_uid uuid := auth.uid();
  v_req public.verification_requests;
  v_contract record;
begin
  if not public.has_admin_role(v_uid, array['super_admin','verification_reviewer']) then
    raise exception 'دسترسی مدیریتی لازم است.';
  end if;
  if p_decision not in ('approved','rejected','resubmission_required') then
    raise exception 'تصمیم نامعتبر است.';
  end if;
  if p_decision <> 'approved' and coalesce(trim(p_reason), '') = '' then
    raise exception 'برای رد یا درخواست ارسال مجدد، دلیل الزامی است.';
  end if;

  select * into v_req from public.verification_requests where id = p_request_id for update;
  if v_req.id is null then raise exception 'درخواست پیدا نشد.'; end if;

  update public.verification_requests
  set status = p_decision,
      reviewed_at = now(),
      reviewer_id = v_uid,
      decision_reason = nullif(trim(p_reason), ''),
      resubmission_count = case when p_decision = 'resubmission_required' then resubmission_count + 1 else resubmission_count end
  where id = p_request_id;

  update public.profiles set identity_status = p_decision where id = v_req.user_id;

  insert into public.verification_history (request_id, actor_id, action, from_status, to_status, reason)
  values (p_request_id, v_uid, 'review', v_req.status, p_decision, nullif(trim(p_reason), ''));

  insert into public.notifications (user_id, type, title, body, link, severity)
  values (
    v_req.user_id,
    'verification_' || p_decision,
    case p_decision
      when 'approved' then 'احراز هویت شما تأیید شد'
      when 'rejected' then 'درخواست احراز هویت رد شد'
      else 'نیاز به ارسال مجدد مدارک'
    end,
    coalesce(nullif(trim(p_reason), ''),
      case p_decision
        when 'approved' then 'اکنون می‌توانید طرف دوم قرارداد را دعوت کنید.'
        else 'برای جزئیات به صفحه احراز هویت مراجعه کنید.'
      end),
    '/verification',
    case p_decision when 'approved' then 'success' when 'rejected' then 'error' else 'warning' end
  );

  if p_decision = 'approved' then
    -- Unblock contracts where this user is a party.
    update public.contracts c
    set status = case
      when (
        select count(*) from public.contract_parties cp
        where cp.contract_id = c.id and cp.user_id is not null and public.identity_approved(cp.user_id)
      ) >= 2 then 'awaiting_signature'
      else 'awaiting_second_party'
    end
    where c.status in ('in_review','awaiting_second_party')
      and exists (
        select 1 from public.contract_parties cp
        where cp.contract_id = c.id and cp.user_id = v_req.user_id
      );

    for v_contract in
      select id, status from public.contracts c
      where exists (select 1 from public.contract_parties cp where cp.contract_id = c.id and cp.user_id = v_req.user_id)
        and c.status in ('awaiting_second_party','awaiting_signature')
    loop
      insert into public.contract_events (contract_id, actor_id, event_type, message)
      values (v_contract.id, v_uid, 'identity_approved', 'احراز هویت یکی از طرفین تأیید شد.');
    end loop;
  end if;

  insert into public.audit_logs (actor_id, action, entity_type, entity_id, metadata)
  values (v_uid, 'verification.' || p_decision, 'verification_request', p_request_id,
          jsonb_build_object('reason', p_reason, 'user', v_req.user_id));

  return jsonb_build_object('status', p_decision);
end;
$$;

create or replace function public.admin_set_role(p_user_id uuid, p_role text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_uid uuid := auth.uid();
begin
  if not public.has_admin_role(v_uid, array['super_admin']) then
    raise exception 'فقط مدیر ارشد می‌تواند نقش‌ها را تغییر دهد.';
  end if;
  if p_user_id = v_uid and p_role is null then
    raise exception 'نمی‌توانید نقش مدیریتی خود را حذف کنید.';
  end if;

  if p_role is null then
    delete from public.admin_roles where user_id = p_user_id;
  else
    if p_role not in ('super_admin','verification_reviewer','support_admin') then
      raise exception 'نقش نامعتبر است.';
    end if;
    insert into public.admin_roles (user_id, role, granted_by)
    values (p_user_id, p_role, v_uid)
    on conflict (user_id) do update set role = excluded.role, granted_by = excluded.granted_by, granted_at = now();
  end if;

  insert into public.audit_logs (actor_id, action, entity_type, entity_id, metadata)
  values (v_uid, 'admin.role_changed', 'user', p_user_id, jsonb_build_object('role', p_role));

  return jsonb_build_object('ok', true);
end;
$$;

create or replace function public.admin_stats()
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_uid uuid := auth.uid();
begin
  if not public.is_admin(v_uid) then raise exception 'دسترسی مدیریتی لازم است.'; end if;
  return jsonb_build_object(
    'users', (select count(*) from public.profiles),
    'contracts', (select count(*) from public.contracts),
    'pending_verifications', (select count(*) from public.verification_requests where status in ('submitted','under_review')),
    'approved_verifications', (select count(*) from public.verification_requests where status = 'approved'),
    'rejected_verifications', (select count(*) from public.verification_requests where status in ('rejected','resubmission_required')),
    'awaiting_signature', (select count(*) from public.contracts where status = 'awaiting_signature'),
    'completed', (select count(*) from public.contracts where status = 'completed')
  );
end;
$$;

create or replace function public.request_data_deletion()
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'دسترسی غیرمجاز.'; end if;
  insert into public.audit_logs (actor_id, action, entity_type, entity_id, metadata)
  values (v_uid, 'data_deletion_requested', 'user', v_uid, jsonb_build_object('requested_at', now()));

  insert into public.notifications (user_id, type, title, body, link, severity)
  select ar.user_id, 'data_deletion_requested', 'درخواست حذف داده هویتی',
         'کاربری درخواست حذف داده‌های هویتی ثبت کرده است.', '/admin/settings', 'warning'
  from public.admin_roles ar;

  return jsonb_build_object('ok', true);
end;
$$;

-- ----------------------------------------------------------------------------
-- Seed contract templates (safer defaults, no personal data)
-- ----------------------------------------------------------------------------
do $$
declare
  t record;
  v_id uuid;
begin
  for t in
    select * from (values
      ('logo-design','قرارداد طراحی لوگو','طراحی نشانه، نسخه‌های کاربردی و تحویل فایل‌های نهایی برند.','هویت بصری','sparkles','طراحی لوگو',1),
      ('brand-identity','قرارداد طراحی هویت برند','هویت بصری کامل شامل لوگو، رنگ، تایپوگرافی و کتاب برند.','هویت بصری','palette','طراحی هویت برند',2),
      ('font-design','قرارداد طراحی فونت','طراحی و توسعه فونت اختصاصی فارسی با تحویل فایل‌های وب و دسکتاپ.','تایپوگرافی','type','طراحی فونت',3),
      ('packaging','قرارداد طراحی بسته‌بندی','طراحی جعبه و بسته‌بندی محصول با دی‌لاین و راهنمای چاپ.','چاپ و بسته‌بندی','package','طراحی بسته‌بندی',4),
      ('banner','قرارداد طراحی بنر','طراحی بنر تبلیغاتی چاپی یا دیجیتال در سایزهای توافق‌شده.','تبلیغات','image','طراحی بنر',5),
      ('catalog','قرارداد طراحی کاتالوگ و بروشور','طراحی و صفحه‌آرایی کاتالوگ یا بروشور با فایل آماده چاپ.','چاپ و بسته‌بندی','book','طراحی کاتالوگ و بروشور',6),
      ('social-content','قرارداد طراحی محتوای شبکه‌های اجتماعی','تولید پست و استوری با تقویم محتوایی مشخص.','محتوای دیجیتال','instagram','طراحی محتوای شبکه‌های اجتماعی',7),
      ('illustration','قرارداد طراحی تصویرسازی','تصویرسازی اختصاصی برای کمپین، کتاب یا محصول.','هویت بصری','brush','تصویرسازی',8),
      ('motion','قرارداد موشن گرافیک','ساخت ویدیوی موشن گرافیک با صداگذاری و خروجی نهایی.','محتوای دیجیتال','film','موشن گرافیک',9),
      ('website-design','قرارداد طراحی وب‌سایت','طراحی رابط کاربری و پیاده‌سازی سایت با تحویل نسخه نهایی.','وب','monitor','طراحی وب‌سایت',10),
      ('custom','قرارداد سفارشی','قرارداد آزاد برای همکاری‌های خاص با بندهای قابل ویرایش.','عمومی','file-text','موضوع قرارداد',11)
    ) as x(slug, title, description, category, icon, subject, sort_order)
  loop
    insert into public.contract_templates (slug, title, description, category, icon, sort_order, is_active)
    values (t.slug, t.title, t.description, t.category, t.icon, t.sort_order, true)
    on conflict (slug) do update
      set title = excluded.title,
          description = excluded.description,
          category = excluded.category,
          icon = excluded.icon,
          sort_order = excluded.sort_order
    returning id into v_id;

    if not exists (select 1 from public.contract_template_versions where template_id = v_id and is_current) then
      insert into public.contract_template_versions (template_id, version, is_current, payload)
      values (v_id, 1, true, jsonb_build_object('clauses', jsonb_build_array(
        jsonb_build_object('key','obligations_first','title','تعهدات طرف اول','body',
          'طرف اول متعهد می‌شود اطلاعات، محتوا و دسترسی‌های لازم برای ' || t.subject || ' را در زمان مقرر در اختیار طرف دوم قرار دهد و بازخوردهای خود را در بازه‌های توافق‌شده ارائه کند.'),
        jsonb_build_object('key','obligations_second','title','تعهدات طرف دوم','body',
          t.subject || ' مطابق شرح خدمات، با کیفیت متعارف حرفه‌ای و در بازه زمانی توافق‌شده انجام می‌شود و پیشرفت کار به‌صورت منظم گزارش می‌شود.'),
        jsonb_build_object('key','revisions','title','سیاست بازبینی','body',
          'تعداد بازبینی‌های شامل در این قرارداد مطابق بند پروژه است. بازبینی‌های مازاد تنها با توافق کتبی طرفین و در قالب الحاقیه انجام می‌شود.'),
        jsonb_build_object('key','payment','title','شرایط پرداخت','body',
          'مبالغ مقرر بر اساس جدول مالی این قرارداد و در مهلت‌های تعیین‌شده پرداخت می‌شود. تأخیر بیش از مهلت توافق‌شده حق توقف کار را برای طرف دوم ایجاد می‌کند.'),
        jsonb_build_object('key','ip','title','مالکیت معنوی','body',
          'پس از تسویه کامل مبلغ قرارداد، حقوق مادی و معنوی خروجی‌های نهایی به طرف اول منتقل می‌شود. حق نمایش نمونه‌کار برای طرف دوم در چارچوب عرف حرفه‌ای محفوظ است، مگر خلاف آن توافق شود.'),
        jsonb_build_object('key','confidentiality','title','محرمانگی','body',
          'هر یک از طرفین متعهد می‌شود اطلاعات محرمانه طرف دیگر را که در جریان این همکاری در اختیار او قرار می‌گیرد، بدون اجازه کتبی افشا نکند. این تعهد پس از پایان قرارداد نیز معتبر است.'),
        jsonb_build_object('key','cancellation','title','فسخ و لغو','body',
          'در صورت لغو قرارداد توسط طرف اول، هزینه‌های انجام‌شده تا زمان لغو بر عهده اوست. لغو توسط طرف دوم تنها با ارائه دلیل موجه و بازگرداندن پیش‌پرداخت‌های مصرف‌نشده امکان‌پذیر است.'),
        jsonb_build_object('key','delay','title','تأخیر و فورس‌ماژور','body',
          'تأخیر ناشی از عوامل خارج از کنترل طرفین موجب مسئولیت نیست؛ اما طرف متأثر موظف است موضوع را در نخستین فرصت اطلاع دهد.'),
        jsonb_build_object('key','dispute','title','حل اختلاف','body',
          'اختلافات ابتدا از طریق مذاکره مستقیم و در بازه حداکثر سی روز حل‌وفصل می‌شود. در صورت عدم توافق، مرجع رسیدگی قانونی صالح خواهد بود. این قرارداد جایگزین مشاوره حقوقی تخصصی نیست.')
      )));
    end if;
  end loop;
end $$;
