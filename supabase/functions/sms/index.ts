// PEYMANO | SMS service (Kavenegar) — Supabase Edge Function
// ---------------------------------------------------------------------------
// Actions (POST JSON):
//   { action: 'health' }
//   { action: 'otp_request', phone, purpose: 'admin_login' | 'verify_phone' }
//   { action: 'otp_verify',  phone, purpose, code }
//   { action: 'notify', contractId, kind: 'invitation' | 'signed' | 'completed' }
//
// Secrets (Dashboard → Edge Functions → Secrets):
//   KAVENEGAR_API_KEY   required — from panel.kavenegar.com → تنظیمات → کلید API
//   KAVENEGAR_SENDER    optional — e.g. 10008663 (a shared line you own)
//   KAVENEGAR_TEMPLATE  optional — template name for `verify/lookup` (OTP)
//   SMS_DEV_MODE        optional — 'true' logs codes instead of sending them
//
// SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY are injected by the platform.

import { createClient } from 'npm:@supabase/supabase-js@2';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS, 'Content-Type': 'application/json; charset=utf-8' },
  });

const admin = () =>
  createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

/** 989121234567 → 09121234567 (Kavenegar expects the local form). */
const toLocal = (phone: string) => (phone.startsWith('98') ? `0${phone.slice(2)}` : phone);

const maskPhone = (phone: string) => `0${phone.slice(2, 5)}***${phone.slice(-4)}`;

type SendResult = { ok: boolean; error?: string; messageId?: string };

async function sendSms(phone: string, message: string, otpCode?: string): Promise<SendResult> {
  const key = Deno.env.get('KAVENEGAR_API_KEY');
  if (!key) return { ok: false, error: 'sms_not_configured' };
  if (Deno.env.get('SMS_DEV_MODE') === 'true') return { ok: true, messageId: 'dev-mode' };

  // The key sits in the URL path, so it must be percent-encoded: Kavenegar keys
  // can contain `+`, `/` and `=` which would otherwise split the path.
  const encodedKey = encodeURIComponent(key);
  const receptor = toLocal(phone);
  const template = Deno.env.get('KAVENEGAR_TEMPLATE');
  const sender = Deno.env.get('KAVENEGAR_SENDER');

  try {
    let url: string;
    if (otpCode && template) {
      // Dedicated verification route: works even for numbers that block ads.
      const params = new URLSearchParams({ receptor, token: otpCode, template });
      url = `https://api.kavenegar.com/v1/${encodedKey}/verify/lookup.json?${params.toString()}`;
    } else {
      const params = new URLSearchParams({ receptor, message });
      if (sender) params.set('sender', sender);
      url = `https://api.kavenegar.com/v1/${encodedKey}/sms/send.json?${params.toString()}`;
    }

    const res = await fetch(url, { method: 'POST' });
    const body = await res.json().catch(() => null);
    const entry = body?.entries?.[0];
    const status = body?.return?.status ?? res.status;

    if (!res.ok || status !== 200 || entry?.status !== 1) {
      const reason =
        body?.return?.message ??
        (entry?.status !== 1 ? `entry_status_${entry?.status}` : `http_${res.status}`);
      return { ok: false, error: String(reason).slice(0, 200) };
    }
    return { ok: true, messageId: entry?.messageid ? String(entry.messageid) : undefined };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'network_error' };
  }
}

async function logSms(db: any, row: Record<string, unknown>) {
  try {
    await db.from('sms_messages').insert(row);
  } catch {
    /* logging must never break the flow */
  }
}

async function callerId(req: Request): Promise<string | null> {
  const header = req.headers.get('Authorization') ?? '';
  const token = header.replace(/^Bearer\s+/i, '');
  if (!token) return null;
  const db = admin();
  const { data, error } = await db.auth.getUser(token);
  if (error || !data?.user) return null;
  return data.user.id;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return json({ ok: false, error: 'method_not_allowed' }, 405);

  let payload: any;
  try {
    payload = await req.json();
  } catch {
    return json({ ok: false, error: 'bad_json' }, 400);
  }

  const action = String(payload?.action ?? '');
  const db = admin();

  // ------------------------------------------------------------------ health
  if (action === 'health') {
    return json({
      ok: true,
      provider: 'kavenegar',
      configured: Boolean(Deno.env.get('KAVENEGAR_API_KEY')),
      template: Boolean(Deno.env.get('KAVENEGAR_TEMPLATE')),
      sender: Boolean(Deno.env.get('KAVENEGAR_SENDER')),
      devMode: Deno.env.get('SMS_DEV_MODE') === 'true',
    });
  }

  const phone = typeof payload?.phone === 'string' ? payload.phone.trim() : '';
  const purpose = String(payload?.purpose ?? '');
  if (!['otp_request', 'otp_verify'].includes(action) && action !== 'notify') {
    return json({ ok: false, error: 'unknown_action' }, 400);
  }
  if (action !== 'notify' && !['admin_login', 'verify_phone'].includes(purpose)) {
    return json({ ok: false, error: 'unknown_purpose' }, 400);
  }

  // -------------------------------------------------------------- otp_request
  if (action === 'otp_request') {
    const uid = purpose === 'verify_phone' ? await callerId(req) : null;
    if (purpose === 'verify_phone' && !uid) return json({ ok: false, error: 'auth_required' }, 401);

    const { data, error } = await db.rpc('otp_create', {
      p_phone: phone,
      p_purpose: purpose,
      p_user_id: uid,
    });
    if (error) return json({ ok: false, error: 'server_error', detail: error.message }, 500);
    if (!data?.ok) return json(data);

    // Unknown phone for admin_login: identical response, nothing is sent.
    if (data.send === false) {
      return json({ ok: true, sent: false, ttl: data.ttl_seconds });
    }

    const text =
      purpose === 'admin_login'
        ? `کد ورود شما به اتاق فرمان پیمانو: ${data.code}\nاین کد ۵ دقیقه اعتبار دارد و فقط یک‌بار قابل استفاده است.`
        : `کد تأیید شماره موبایل شما در پیمانو: ${data.code}\nاین کد ۵ دقیقه اعتبار دارد.`;

    const result = await sendSms(phone, text, data.code);
    await logSms(db, {
      phone,
      kind: 'otp',
      purpose,
      status: result.ok ? 'sent' : 'failed',
      provider_message_id: result.messageId ?? null,
      error: result.ok ? null : result.error,
      user_id: data.user_id ?? null,
      body_length: text.length,
      sent_at: result.ok ? new Date().toISOString() : null,
    });

    if (!result.ok) {
      const message =
        result.error === 'sms_not_configured'
          ? 'سرویس پیامک هنوز تنظیم نشده است؛ کلید کاوه‌نگار را در Secrets پروژه ثبت کنید.'
          : 'ارسال پیامک ناموفق بود. چند دقیقه دیگر دوباره تلاش کنید.';
      return json({ ok: false, error: result.error, message });
    }
    return json({ ok: true, sent: true, ttl: data.ttl_seconds });
  }

  // --------------------------------------------------------------- otp_verify
  if (action === 'otp_verify') {
    const code = String(payload?.code ?? '').trim();
    const { data, error } = await db.rpc('otp_check', {
      p_phone: phone,
      p_purpose: purpose,
      p_code: code,
    });
    if (error) return json({ ok: false, error: 'server_error', detail: error.message }, 500);
    if (!data?.ok) return json(data);

    if (purpose === 'verify_phone') return json({ ok: true, verified: true });

    // admin_login → hand back a single-use token the browser can exchange for a session.
    if (!data.email) return json({ ok: false, error: 'no_account' });
    const { data: link, error: linkError } = await db.auth.admin.generateLink({
      type: 'magiclink',
      email: data.email,
    });
    const tokenHash = (link as any)?.properties?.hashed_token;
    if (linkError || !tokenHash) {
      return json({ ok: false, error: 'signin_failed', detail: linkError?.message }, 500);
    }
    return json({ ok: true, token_hash: tokenHash, role: data.role ?? null });
  }

  // ------------------------------------------------------------------- notify
  const uid = await callerId(req);
  if (!uid) return json({ ok: false, error: 'auth_required' }, 401);

  const contractId = String(payload?.contractId ?? '');
  const kind = String(payload?.kind ?? '');
  if (!['invitation', 'signed', 'completed'].includes(kind)) {
    return json({ ok: false, error: 'unknown_kind' }, 400);
  }

  const { data: targetData, error: targetError } = await db.rpc('sms_contract_targets', {
    p_contract_id: contractId,
    p_actor: uid,
    p_kind: kind,
  });
  if (targetError) return json({ ok: false, error: 'server_error', detail: targetError.message }, 500);
  if (!targetData?.ok) return json(targetData);

  const actor = targetData.actor_name || 'طرف قرارداد';
  const reference = targetData.reference;
  const site = 'peymano';
  let sent = 0;
  let skipped = 0;

  for (const target of targetData.targets ?? []) {
    const text =
      kind === 'invitation'
        ? `${actor} شما را به قرارداد ${reference} در پیمانو دعوت کرد. برای مشاهده و امضا وارد حساب خود شوید.`
        : kind === 'signed'
          ? `${actor} قرارداد ${reference} را در پیمانو امضا کرد. برای بررسی نسخه نهایی وارد حساب خود شوید.`
          : `قرارداد ${reference} نهایی شد و نسخه امضاشده آماده است. پیمانو`;

    // One message per contract + kind + recipient.
    const { error: dedupeError } = await db
      .from('sms_messages')
      .insert({
        phone: target.phone,
        kind: 'notification',
        purpose: kind,
        status: 'queued',
        contract_id: contractId,
        dedupe_key: target.dedupe,
      });
    if (dedupeError) {
      skipped += 1; // already notified
      continue;
    }

    if (Deno.env.get('SMS_DEV_MODE') === 'true' || !Deno.env.get('KAVENEGAR_API_KEY')) {
      await db
        .from('sms_messages')
        .update({ status: 'skipped', error: 'not_configured', body_length: text.length })
        .eq('dedupe_key', target.dedupe);
      skipped += 1;
      continue;
    }

    const result = await sendSms(target.phone, text);
    await db
      .from('sms_messages')
      .update({
        status: result.ok ? 'sent' : 'failed',
        provider_message_id: result.messageId ?? null,
        error: result.ok ? null : result.error,
        body_length: text.length,
        sent_at: result.ok ? new Date().toISOString() : null,
      })
      .eq('dedupe_key', target.dedupe);
    if (result.ok) sent += 1;
  }

  return json({ ok: true, sent, skipped, total: (targetData.targets ?? []).length, site });
});
