-- ===========================================================================
-- PEYMANO | Rubika bot notifications for admins
-- ---------------------------------------------------------------------------
-- The owner asked for admin notifications to arrive through a Rubika bot.
-- Design notes:
--   * The bot token lives in a table with RLS enabled and NO policies, so only
--     the service role (edge function) can read it. Admins never get it back
--     through the API — the panel only shows the last 4 characters.
--   * Every event is written to `rubika_outbox` first, then pg_net pings the
--     `rubika` edge function. If the HTTP call fails the row stays `pending`
--     and can be flushed from the panel, so a notification is never lost
--     silently.
--   * Notification failures must never break the business transaction, so all
--     trigger bodies swallow their own errors.
-- ===========================================================================

create table if not exists public.rubika_config (
  id boolean primary key default true,
  enabled boolean not null default false,
  bot_token text,
  webhook_secret text not null default encode(extensions.gen_random_bytes(24), 'hex'),
  chats jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now(),
  updated_by uuid,
  constraint rubika_config_single_row check (id is true)
);

alter table public.rubika_config enable row level security;
revoke all on public.rubika_config from anon, authenticated;
insert into public.rubika_config (id) values (true) on conflict (id) do nothing;

create table if not exists public.rubika_outbox (
  id uuid primary key default gen_random_uuid(),
  event text not null,
  payload jsonb not null default '{}'::jsonb,
  status text not null default 'pending' check (status in ('pending', 'sent', 'failed', 'skipped')),
  attempts integer not null default 0,
  error text,
  created_at timestamptz not null default now(),
  sent_at timestamptz
);

create index if not exists rubika_outbox_status_idx on public.rubika_outbox (status, created_at desc);

alter table public.rubika_outbox enable row level security;
revoke all on public.rubika_outbox from anon, authenticated;

/* --------------------------------- read ---------------------------------- */

create or replace function public.admin_rubika_get()
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v public.rubika_config;
begin
  if not public.is_admin(auth.uid()) then
    return jsonb_build_object('ok', false, 'error', 'forbidden');
  end if;

  select * into v from public.rubika_config where id;

  return jsonb_build_object(
    'ok', true,
    'enabled', coalesce(v.enabled, false),
    'chats', coalesce(v.chats, '[]'::jsonb),
    'has_token', coalesce(v.bot_token, '') <> '',
    'token_hint', case when coalesce(v.bot_token, '') = '' then null else right(v.bot_token, 4) end,
    'updated_at', v.updated_at
  );
end;
$$;

/* --------------------------------- write --------------------------------- */

create or replace function public.admin_rubika_set(
  p_token text default null,
  p_chats jsonb default null,
  p_enabled boolean default null
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_role text;
  v_chats jsonb;
begin
  if not public.is_admin(auth.uid()) then
    return jsonb_build_object('ok', false, 'error', 'forbidden');
  end if;

  if p_chats is not null then
    if jsonb_typeof(p_chats) <> 'array' then
      return jsonb_build_object('ok', false, 'error', 'chats_must_be_array');
    end if;
    -- Keep only well-formed entries: {chat_id: text, label?: text}
    select coalesce(jsonb_agg(entry), '[]'::jsonb) into v_chats
    from (
      select jsonb_build_object(
        'chat_id', btrim(elem->>'chat_id'),
        'label', coalesce(nullif(btrim(elem->>'label'), ''), null)
      ) as entry
      from jsonb_array_elements(p_chats) elem
      where coalesce(btrim(elem->>'chat_id'), '') <> ''
    ) t;
  end if;

  update public.rubika_config
  set bot_token = case
        when p_token is null or btrim(p_token) = '' then bot_token
        else btrim(p_token)
      end,
      chats = coalesce(v_chats, chats),
      enabled = coalesce(p_enabled, enabled),
      updated_at = now(),
      updated_by = auth.uid()
  where id;

  select role into v_role from public.admin_roles where user_id = auth.uid() limit 1;

  insert into public.audit_logs (actor_id, actor_role, action, entity_type, entity_id, metadata)
  values (
    auth.uid(),
    v_role,
    'rubika_config_updated',
    'rubika_config',
    null,
    jsonb_build_object(
      'token_changed', p_token is not null and btrim(p_token) <> '',
      'chats', coalesce(v_chats, (select chats from public.rubika_config where id)),
      'enabled', coalesce(p_enabled, (select enabled from public.rubika_config where id))
    )
  );

  return jsonb_build_object('ok', true);
end;
$$;

create or replace function public.admin_rubika_clear_token()
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  if not public.is_admin(auth.uid()) then
    return jsonb_build_object('ok', false, 'error', 'forbidden');
  end if;

  update public.rubika_config
  set bot_token = null, enabled = false, updated_at = now(), updated_by = auth.uid()
  where id;

  insert into public.audit_logs (actor_id, actor_role, action, entity_type, entity_id, metadata)
  values (auth.uid(), null, 'rubika_token_cleared', 'rubika_config', null, '{}'::jsonb);

  return jsonb_build_object('ok', true);
end;
$$;

/* --------------------------------- outbox -------------------------------- */

create or replace function public.admin_rubika_outbox(p_limit integer default 20)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_rows jsonb;
begin
  if not public.is_admin(auth.uid()) then
    return jsonb_build_object('ok', false, 'error', 'forbidden');
  end if;

  select coalesce(jsonb_agg(row), '[]'::jsonb) into v_rows
  from (
    select jsonb_build_object(
      'id', id,
      'event', event,
      'status', status,
      'attempts', attempts,
      'error', error,
      'created_at', created_at,
      'sent_at', sent_at
    ) as row
    from public.rubika_outbox
    order by created_at desc
    limit greatest(1, least(coalesce(p_limit, 20), 100))
  ) t;

  return jsonb_build_object('ok', true, 'rows', v_rows);
end;
$$;

/* ------------------------------ dispatch hook ---------------------------- */

-- Enqueues the event and asks the edge function to deliver it. Returns the
-- outbox id so callers (and the panel) can retry a specific row.
create or replace function public.rubika_notify(p_event text, p_payload jsonb)
returns uuid
language plpgsql
security definer
set search_path = public, extensions, net
as $$
declare
  v public.rubika_config;
  v_id uuid;
begin
  select * into v from public.rubika_config where id;

  if not found
     or not coalesce(v.enabled, false)
     or coalesce(v.bot_token, '') = ''
     or jsonb_array_length(coalesce(v.chats, '[]'::jsonb)) = 0 then
    return null;
  end if;

  insert into public.rubika_outbox (event, payload)
  values (p_event, coalesce(p_payload, '{}'::jsonb))
  returning id into v_id;

  perform net.http_post(
    url := 'https://woewpjuhmbdkwhcackiv.supabase.co/functions/v1/rubika',
    body := jsonb_build_object('action', 'dispatch', 'outbox_id', v_id),
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-peymano-signature', v.webhook_secret
    ),
    timeout_milliseconds := 10000
  );

  return v_id;
exception
  when others then
    -- Never break the caller's transaction because of a notification.
    return null;
end;
$$;

revoke all on function public.rubika_notify(text, jsonb) from anon, authenticated;

/* -------------------------------- triggers ------------------------------- */

create or replace function public.trg_rubika_verification_request()
returns trigger
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_name text;
  v_phone text;
begin
  select coalesce(
           nullif(btrim(coalesce(first_name, '') || ' ' || coalesce(last_name, '')), ''),
           email,
           'کاربر پیمانو'
         ),
         phone
    into v_name, v_phone
  from public.profiles
  where id = new.user_id;

  perform public.rubika_notify(
    'verification_new',
    jsonb_build_object(
      'request_id', new.id,
      'reference', new.reference_code,
      'user_id', new.user_id,
      'name', v_name,
      'phone', v_phone,
      'at', now()
    )
  );

  return new;
exception
  when others then
    return new;
end;
$$;

drop trigger if exists rubika_on_verification_request on public.verification_requests;
create trigger rubika_on_verification_request
after insert on public.verification_requests
for each row execute function public.trg_rubika_verification_request();

create or replace function public.trg_rubika_contract_created()
returns trigger
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_name text;
begin
  select coalesce(
           nullif(btrim(coalesce(first_name, '') || ' ' || coalesce(last_name, '')), ''),
           email,
           'کاربر پیمانو'
         )
    into v_name
  from public.profiles
  where id = new.created_by;

  perform public.rubika_notify(
    'contract_created',
    jsonb_build_object(
      'contract_id', new.id,
      'reference', new.reference_code,
      'title', new.title,
      'created_by', new.created_by,
      'name', v_name,
      'at', now()
    )
  );

  return new;
exception
  when others then
    return new;
end;
$$;

drop trigger if exists rubika_on_contract_created on public.contracts;
create trigger rubika_on_contract_created
after insert on public.contracts
for each row execute function public.trg_rubika_contract_created();

create or replace function public.trg_rubika_contract_signed()
returns trigger
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_contract public.contracts;
  v_name text;
begin
  select * into v_contract from public.contracts where id = new.contract_id;

  select coalesce(
           nullif(btrim(coalesce(first_name, '') || ' ' || coalesce(last_name, '')), ''),
           email,
           new.declared_name,
           'کاربر پیمانو'
         )
    into v_name
  from public.profiles
  where id = new.signer_id;

  perform public.rubika_notify(
    'contract_signed',
    jsonb_build_object(
      'contract_id', new.contract_id,
      'reference', v_contract.reference_code,
      'title', v_contract.title,
      'status', v_contract.status,
      'party_role', new.party_role,
      'signer', coalesce(v_name, new.declared_name),
      'version', new.contract_version,
      'at', new.signed_at
    )
  );

  return new;
exception
  when others then
    return new;
end;
$$;

drop trigger if exists rubika_on_contract_signed on public.contract_signatures;
create trigger rubika_on_contract_signed
after insert on public.contract_signatures
for each row execute function public.trg_rubika_contract_signed();

create or replace function public.trg_rubika_contract_completed()
returns trigger
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  if new.status = 'completed' and coalesce(old.status, '') <> 'completed' then
    perform public.rubika_notify(
      'contract_completed',
      jsonb_build_object(
        'contract_id', new.id,
        'reference', new.reference_code,
        'title', new.title,
        'at', coalesce(new.completed_at, now())
      )
    );
  end if;

  return new;
exception
  when others then
    return new;
end;
$$;

drop trigger if exists rubika_on_contract_completed on public.contracts;
create trigger rubika_on_contract_completed
after update of status on public.contracts
for each row execute function public.trg_rubika_contract_completed();

comment on table public.rubika_config is 'Rubika bot credentials — service role only, never exposed through the API.';
comment on table public.rubika_outbox is 'Queue of admin notifications sent to Rubika; retryable from the admin panel.';
