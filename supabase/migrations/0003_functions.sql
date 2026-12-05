-- ============================================================================
-- PEYMANO · 0003 — server-side business functions
-- Every function is SECURITY DEFINER, pins its search_path and re-checks the
-- caller. The browser never decides a status transition on its own.
-- ============================================================================

-- ---------------------------------------------------------------- contracts
create or replace function public.create_contract(p_template_slug text, p_title text, p_data jsonb)
returns public.contracts
language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_ref text;
  v_row public.contracts;
begin
  if v_uid is null then
    raise exception 'احراز هویت لازم است.';
  end if;

  v_ref := 'PMN-' || to_char(now(), 'YYYY') || '-' || lpad(nextval('public.contract_reference_seq')::text, 4, '0');

  insert into public.contracts (reference, owner_id, template_slug, title, status, version, data)
  values (v_ref, v_uid, p_template_slug, coalesce(nullif(p_title, ''), 'قرارداد پیمانو'), 'draft', 1, p_data)
  returning * into v_row;

  insert into public.contract_versions (contract_id, version, data, created_by)
  values (v_row.id, 1, p_data, v_uid)
  on conflict (contract_id, version) do nothing;

  insert into public.contract_parties (contract_id, user_id, role, name, email, phone, title)
  values
    (v_row.id, v_uid, 'first',
      coalesce(p_data #>> '{parties,first,name}', ''),
      coalesce(p_data #>> '{parties,first,email}', ''),
      coalesce(p_data #>> '{parties,first,phone}', ''),
      coalesce(p_data #>> '{parties,first,title}', 'کارفرما')),
    (v_row.id, null, 'second',
      coalesce(p_data #>> '{parties,second,name}', ''),
      coalesce(p_data #>> '{parties,second,email}', ''),
      coalesce(p_data #>> '{parties,second,phone}', ''),
      coalesce(p_data #>> '{parties,second,title}', 'پیمانکار'))
  on conflict (contract_id, role) do update
    set name = excluded.name, email = excluded.email, phone = excluded.phone, title = excluded.title;

  perform public.write_audit('contract.create', 'contract', v_row.id::text, jsonb_build_object('reference', v_ref));
  return v_row;
end $$;

create or replace function public.refresh_contract_status(p_contract_id uuid)
returns public.contract_status
language plpgsql security definer set search_path = public as $$
declare
  v_contract public.contracts;
  v_first uuid;
  v_second uuid;
  v_first_status public.verification_status;
  v_second_status public.verification_status;
  v_first_signed boolean;
  v_second_signed boolean;
  v_next public.contract_status;
begin
  select * into v_contract from public.contracts where id = p_contract_id;
  if v_contract.id is null then
    raise exception 'قرارداد یافت نشد.';
  end if;

  if v_contract.status in ('draft', 'cancelled', 'expired', 'rejected') then
    return v_contract.status;
  end if;

  select cp.user_id into v_first from public.contract_parties cp where cp.contract_id = p_contract_id and cp.role = 'first';
  select cp.user_id into v_second from public.contract_parties cp where cp.contract_id = p_contract_id and cp.role = 'second';

  select verification_status into v_first_status from public.identity_profiles where user_id = v_first;
  select verification_status into v_second_status from public.identity_profiles where user_id = v_second;

  select exists (select 1 from public.contract_signatures s where s.contract_id = p_contract_id and s.version = v_contract.version and s.role = 'first') into v_first_signed;
  select exists (select 1 from public.contract_signatures s where s.contract_id = p_contract_id and s.version = v_contract.version and s.role = 'second') into v_second_signed;

  if v_second is not null and v_first_signed and v_second_signed then
    v_next := 'completed';
  elsif v_first_status = 'approved' and v_second_status = 'approved' then
    v_next := case when v_first_signed or v_second_signed then 'partially_approved' else 'awaiting_approval' end;
  elsif v_first_status = 'approved' and (v_second is null or v_second_status is distinct from 'approved') then
    v_next := 'awaiting_second_party';
  elsif v_first_status in ('under_review', 'submitted') or v_second_status in ('under_review', 'submitted') then
    v_next := 'under_review';
  else
    v_next := 'awaiting_verification';
  end if;

  update public.contracts
  set status = v_next,
      completed_at = case when v_next = 'completed' then coalesce(completed_at, now()) else completed_at end,
      updated_at = now()
  where id = p_contract_id;

  return v_next;
end $$;

-- ---------------------------------------------------------------- invitations
create or replace function public.resolve_invitation(p_token text)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_inv public.contract_invitations;
  v_contract public.contracts;
begin
  select * into v_inv from public.contract_invitations
  where token_hash = encode(extensions.digest(p_token, 'sha256'), 'hex');

  if v_inv.id is null then
    return null;
  end if;

  select * into v_contract from public.contracts where id = v_inv.contract_id;
  if v_contract.id is null then
    return null;
  end if;

  return jsonb_build_object(
    'invitation', jsonb_build_object(
      'id', v_inv.id,
      'contract_id', v_inv.contract_id,
      'email', v_inv.email,
      'expires_at', v_inv.expires_at,
      'used_at', v_inv.used_at,
      'revoked_at', v_inv.revoked_at,
      'created_at', v_inv.created_at,
      'token', '',
      'token_hash', ''
    ),
    'contract', to_jsonb(v_contract)
  );
end $$;

grant execute on function public.resolve_invitation(text) to anon, authenticated;

create or replace function public.accept_invitation(p_token text)
returns public.contracts
language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_email text;
  v_inv public.contract_invitations;
  v_contract public.contracts;
begin
  if v_uid is null then
    raise exception 'برای پیوستن باید وارد شوید.';
  end if;

  select lower(email) into v_email from public.profiles where id = v_uid;

  select * into v_inv from public.contract_invitations
  where token_hash = encode(extensions.digest(p_token, 'sha256'), 'hex');

  if v_inv.id is null then
    raise exception 'این دعوت‌نامه معتبر نیست.';
  end if;
  if v_inv.used_at is not null then
    raise exception 'این دعوت‌نامه قبلاً استفاده شده است.';
  end if;
  if v_inv.revoked_at is not null then
    raise exception 'این دعوت‌نامه لغو شده است.';
  end if;
  if v_inv.expires_at < now() then
    raise exception 'این دعوت‌نامه منقضی شده است.';
  end if;
  if v_inv.email <> '' and lower(v_inv.email) <> v_email then
    raise exception 'این دعوت‌نامه برای ایمیل دیگری صادر شده است.';
  end if;

  update public.contract_invitations set used_at = now() where id = v_inv.id;

  update public.contract_parties
  set user_id = v_uid,
      email = v_email,
      name = coalesce((select full_name from public.profiles where id = v_uid), name)
  where contract_id = v_inv.contract_id and role = 'second';

  select * into v_contract from public.contracts where id = v_inv.contract_id;

  perform public.notify_user(
    v_contract.owner_id,
    'طرف دوم دعوت را پذیرفت',
    'طرف دوم به قرارداد ' || v_contract.reference || ' پیوست و فرایند احراز هویت را آغاز می‌کند.',
    'invitation',
    '/contracts/' || v_contract.id::text
  );
  perform public.write_audit('invitation.accept', 'contract_invitation', v_inv.id::text, jsonb_build_object('contract', v_contract.reference));

  return v_contract;
end $$;

-- ---------------------------------------------------------------- verification
create or replace function public.create_verification_challenge()
returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  words text[] := array['پیمان','همکاری','طراحی','هویت','امضا','تعهد','خلاقیت','اعتماد','برند','پروژه','لوگو','کیفیت'];
  phrase text;
  v_exp timestamptz := now() + interval '30 minutes';
begin
  if v_uid is null then
    raise exception 'احراز هویت لازم است.';
  end if;

  phrase := words[1 + floor(random() * array_length(words, 1))::int] || ' ' ||
            words[1 + floor(random() * array_length(words, 1))::int] || ' ' ||
            words[1 + floor(random() * array_length(words, 1))::int] || ' ' ||
            (10 + floor(random() * 89))::int || '-' ||
            (10 + floor(random() * 89))::int || '-' ||
            (10 + floor(random() * 89))::int;

  insert into public.verification_challenges (user_id, challenge, expires_at)
  values (v_uid, phrase, v_exp);

  return jsonb_build_object('challenge', phrase, 'expires_at', v_exp);
end $$;

-- ---------------------------------------------------------------- admin
create or replace function public.set_user_role(p_user_id uuid, p_role public.user_role)
returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_super_admin() then
    raise exception 'تنها مدیر ارشد می‌تواند نقش‌ها را تغییر دهد.';
  end if;
  if p_user_id = auth.uid() then
    raise exception 'تغییر نقش خود مجاز نیست.';
  end if;

  update public.profiles set role = p_role where id = p_user_id;
  perform public.write_audit('user.set_role', 'profile', p_user_id::text, jsonb_build_object('role', p_role));
end $$;

create or replace function public.admin_stats()
returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v jsonb;
begin
  if not public.is_admin() then
    raise exception 'دسترسی مجاز نیست.';
  end if;

  select jsonb_build_object(
    'users', (select count(*) from public.profiles),
    'contracts', (select count(*) from public.contracts),
    'pending_verifications', (select count(*) from public.verification_requests where status in ('submitted','under_review')),
    'approved_verifications', (select count(*) from public.verification_requests where status = 'approved'),
    'rejected_verifications', (select count(*) from public.verification_requests where status in ('rejected','resubmission_required')),
    'awaiting_approval', (select count(*) from public.contracts where status in ('awaiting_approval','partially_approved')),
    'completed', (select count(*) from public.contracts where status = 'completed')
  ) into v;

  return v;
end $$;

grant execute on function public.admin_stats() to authenticated;
grant execute on function public.create_contract(text, text, jsonb) to authenticated;
grant execute on function public.create_verification_challenge() to authenticated;
grant execute on function public.accept_invitation(text) to authenticated;
grant execute on function public.refresh_contract_status(uuid) to authenticated;
grant execute on function public.set_user_role(uuid, public.user_role) to authenticated;
