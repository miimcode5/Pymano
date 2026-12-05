// PEYMANO | Rubika bot — admin notifications
// ---------------------------------------------------------------------------
// Rubika Bot API v3: POST https://botapi.rubika.ir/v3/{token}/{method}
// Responses look like { status: 'OK', data: {...} }.
//
// Actions (POST JSON):
//   { action: 'dispatch', outbox_id }        ← called by the DB trigger (pg_net)
//   { action: 'validate', token }            ← admin: check a token before saving
//   { action: 'test' }                       ← admin: send a test message
//   { action: 'discover' }                   ← admin: read chat ids from getUpdates
//   { action: 'flush', limit? }              ← admin: deliver pending outbox rows
//
// The bot token is stored in public.rubika_config (RLS on, no policies) and is
// only read here with the service role. It is never returned to the browser.
// `dispatch` is authorised by the per-install webhook secret that the database
// sends in x-peymano-signature; every other action requires an admin JWT.

import { createClient } from 'npm:@supabase/supabase-js@2';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-peymano-signature',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS, 'Content-Type': 'application/json; charset=utf-8' },
  });

const db = () =>
  createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

const RUBIKA_BASE = 'https://botapi.rubika.ir/v3';
const MAX_TEXT = 4000;

/* --------------------------------- helpers -------------------------------- */

const faDigits = (value: string) =>
  value.replace(/[0-9]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)]);

function faTime(iso: string | null | undefined): string {
  if (!iso) return '—';
  try {
    const formatted = new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
      dateStyle: 'short',
      timeStyle: 'short',
      timeZone: 'Asia/Tehran',
    }).format(new Date(iso));
    return faDigits(formatted);
  } catch {
    return faDigits(new Date(iso).toISOString().slice(0, 16).replace('T', ' '));
  }
}

type ApiResult = {
  ok: boolean;
  data: Record<string, unknown> | null;
  error?: string;
  httpStatus: number;
  rawStatus?: string;
  rawBody?: string;
};

/**
 * Tokens are pasted by hand out of a Rubika chat, so they often carry a
 * trailing newline, quotes or invisible bidi/zero-width marks. Strip those
 * before the token touches the URL.
 */
const sanitizeToken = (value: string) =>
  value
    .replace(/[\u200b-\u200f\u202a-\u202e\ufeff]/g, '')
    .replace(/[\s"'`]/g, '')
    .trim();

async function callRubika(segment: string, method: string, payload: Record<string, unknown>): Promise<ApiResult> {
  try {
    const res = await fetch(`${RUBIKA_BASE}/${segment}/${method}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    const raw = await res.text();
    let parsed: Record<string, unknown> | null = null;
    try {
      parsed = JSON.parse(raw) as Record<string, unknown>;
    } catch {
      parsed = null;
    }

    const status = typeof parsed?.status === 'string' ? (parsed.status as string) : '';
    const ok = res.ok && (status === 'OK' || parsed?.ok === true);

    return {
      ok,
      data: (parsed?.data as Record<string, unknown>) ?? parsed,
      httpStatus: res.status,
      rawStatus: status || undefined,
      rawBody: raw.slice(0, 300),
      error: ok
        ? undefined
        : String(parsed?.dev_message ?? parsed?.status ?? `http_${res.status}`).slice(0, 300),
    };
  } catch (err) {
    return {
      ok: false,
      data: null,
      httpStatus: 0,
      error: err instanceof Error ? err.message.slice(0, 300) : 'network_error',
    };
  }
}

async function rubika(token: string, method: string, payload: Record<string, unknown> = {}): Promise<ApiResult> {
  const clean = sanitizeToken(token);

  // The documented form puts the token straight into the path, so try that
  // first; only escape it if the raw form fails (a token containing `/` or `?`
  // would otherwise break the URL).
  const first = await callRubika(clean, method, payload);
  if (first.ok) return { ...first, rawStatus: first.rawStatus, rawBody: first.rawBody };

  const encoded = encodeURIComponent(clean);
  if (encoded !== clean) {
    const second = await callRubika(encoded, method, payload);
    if (second.ok) return second;
    return { ...second, error: `${first.error} (raw) / ${second.error} (encoded)` };
  }

  return first;
}

/** Rubika renders plain text; keep lines short and never send an empty body. */
function chunk(text: string): string[] {
  if (text.length <= MAX_TEXT) return [text];
  const out: string[] = [];
  let rest = text;
  while (rest.length > MAX_TEXT) {
    const cut = rest.lastIndexOf('\n', MAX_TEXT);
    const at = cut > MAX_TEXT * 0.6 ? cut : MAX_TEXT;
    out.push(rest.slice(0, at));
    rest = rest.slice(at).replace(/^\n+/, '');
  }
  if (rest.trim()) out.push(rest);
  return out;
}

async function sendTo(token: string, chats: string[], text: string) {
  const results: { chat_id: string; ok: boolean; error?: string }[] = [];
  for (const chatId of chats) {
    let lastError: string | undefined;
    let ok = true;
    for (const part of chunk(text)) {
      const res = await rubika(token, 'sendMessage', { chat_id: chatId, text: part });
      if (!res.ok) {
        ok = false;
        lastError = res.error;
        break;
      }
    }
    results.push({ chat_id: chatId, ok, error: lastError });
  }
  return results;
}

/* ------------------------------ message copy ------------------------------ */

function line(label: string, value: string | null | undefined) {
  const v = (value ?? '').toString().trim();
  return v ? `${label}: ${v}` : null;
}

function compose(event: string, payload: Record<string, unknown>): string {
  const rows: (string | null)[] = [];

  switch (event) {
    case 'verification_new':
      rows.push(
        'درخواست احراز هویت جدید',
        '',
        line('کاربر', payload.name as string),
        line('تلفن', payload.phone as string),
        line('کد پیگیری', payload.reference as string),
        line('زمان', faTime(payload.at as string)),
        '',
        'برای بررسی، وارد پنل مدیریت شوید.',
      );
      break;

    case 'contract_created':
      rows.push(
        'قرارداد جدید ایجاد شد',
        '',
        line('عنوان', payload.title as string),
        line('شماره', payload.reference as string),
        line('سازنده', payload.name as string),
        line('زمان', faTime(payload.at as string)),
      );
      break;

    case 'contract_signed': {
      const role = payload.party_role === 'second_party' ? 'طرف دوم' : 'طرف اول';
      rows.push(
        'تأیید الکترونیکی ثبت شد',
        '',
        line('قرارداد', payload.title as string),
        line('شماره', payload.reference as string),
        line('طرف تأییدکننده', role),
        line('تأییدکننده', payload.signer as string),
        line('نسخه', typeof payload.version === 'number' ? faDigits(String(payload.version)) : null),
        line('زمان', faTime(payload.at as string)),
      );
      break;
    }

    case 'contract_completed':
      rows.push(
        'قرارداد تکمیل شد',
        '',
        line('عنوان', payload.title as string),
        line('شماره', payload.reference as string),
        line('زمان', faTime(payload.at as string)),
        '',
        'همهٔ طرف‌ها نسخهٔ جاری را تأیید کرده‌اند.',
      );
      break;

    default:
      rows.push(`رویداد: ${event}`, '', JSON.stringify(payload).slice(0, 800));
  }

  const body = rows.filter((r) => r !== null).join('\n');
  return `پیمانو | اعلان مدیر\n\n${body}`;
}

/* --------------------------------- dispatch -------------------------------- */

async function dispatchOne(supabase: ReturnType<typeof db>, outboxId: string) {
  const { data: row, error } = await supabase
    .from('rubika_outbox')
    .select('id, event, payload, status, attempts')
    .eq('id', outboxId)
    .maybeSingle();

  if (error) return { ok: false, error: error.message };
  if (!row) return { ok: false, error: 'not_found' };
  if (row.status === 'sent') return { ok: true, skipped: 'already_sent' };

  const { data: cfg } = await supabase
    .from('rubika_config')
    .select('bot_token, chats, enabled')
    .eq('id', true)
    .maybeSingle();

  const token: string | null = cfg?.bot_token ?? null;
  const chats: string[] = Array.isArray(cfg?.chats)
    ? (cfg!.chats as { chat_id?: string }[]).map((c) => String(c?.chat_id ?? '')).filter(Boolean)
    : [];

  if (!token || chats.length === 0 || !cfg?.enabled) {
    await supabase
      .from('rubika_outbox')
      .update({ status: 'skipped', error: 'not_configured', attempts: (row.attempts ?? 0) + 1 })
      .eq('id', outboxId);
    return { ok: false, error: 'not_configured' };
  }

  const text = compose(row.event as string, (row.payload ?? {}) as Record<string, unknown>);
  const results = await sendTo(token, chats, text);
  const failed = results.filter((r) => !r.ok);
  const delivered = results.length - failed.length;

  await supabase
    .from('rubika_outbox')
    .update({
      status: failed.length === 0 ? 'sent' : delivered > 0 ? 'sent' : 'failed',
      attempts: (row.attempts ?? 0) + 1,
      error: failed.length ? failed.map((f) => `${f.chat_id}: ${f.error}`).join('; ').slice(0, 900) : null,
      sent_at: delivered > 0 ? new Date().toISOString() : null,
    })
    .eq('id', outboxId);

  return { ok: delivered > 0, delivered, failed };
}

/* ---------------------------------- auth ---------------------------------- */

async function requireAdmin(supabase: ReturnType<typeof db>, req: Request) {
  const header = req.headers.get('Authorization') ?? '';
  const token = header.toLowerCase().startsWith('bearer ') ? header.slice(7).trim() : '';
  if (!token) return { ok: false as const, error: 'missing_token' };

  const { data, error } = await supabase.auth.getUser(token);
  if (error || !data.user) return { ok: false as const, error: 'invalid_token' };

  const { data: isAdmin } = await supabase.rpc('is_admin', { uid: data.user.id });
  if (!isAdmin) return { ok: false as const, error: 'forbidden' };

  return { ok: true as const, userId: data.user.id };
}

/* --------------------------------- handler -------------------------------- */

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return json({ ok: false, error: 'method_not_allowed' }, 405);

  let body: Record<string, unknown> = {};
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return json({ ok: false, error: 'invalid_json' }, 400);
  }

  const action = String(body.action ?? '');
  const supabase = db();

  const { data: cfg } = await supabase
    .from('rubika_config')
    .select('bot_token, chats, enabled, webhook_secret')
    .eq('id', true)
    .maybeSingle();

  const token: string | null = cfg?.bot_token ?? null;
  const chats: string[] = Array.isArray(cfg?.chats)
    ? (cfg!.chats as { chat_id?: string }[]).map((c) => String(c?.chat_id ?? '')).filter(Boolean)
    : [];

  /* -------------------------- database triggered ------------------------- */
  if (action === 'dispatch') {
    const signature = req.headers.get('x-peymano-signature') ?? '';
    if (!cfg?.webhook_secret || signature !== cfg.webhook_secret) {
      return json({ ok: false, error: 'unauthorized' }, 401);
    }
    const outboxId = String(body.outbox_id ?? '');
    if (!outboxId) return json({ ok: false, error: 'missing_outbox_id' }, 400);
    return json(await dispatchOne(supabase, outboxId));
  }

  /* ------------------------------ admin only ------------------------------ */
  const auth = await requireAdmin(supabase, req);
  if (!auth.ok) return json({ ok: false, error: auth.error }, auth.error === 'forbidden' ? 403 : 401);

  if (action === 'validate') {
    const candidate = sanitizeToken(String(body.token ?? ''));
    if (!candidate) return json({ ok: false, error: 'missing_token' }, 400);

    // A Rubika bot token is short, printable ASCII. Catch a pasted label or a
    // half-copied token here instead of blaming Rubika for it.
    const nonAscii = /[^\x21-\x7E]/.test(candidate);
    if (nonAscii || candidate.length < 8) {
      return json({
        ok: false,
        error: 'token_malformed',
        detail: {
          httpStatus: 0,
          status: 'LOCAL_CHECK',
          body: nonAscii ? 'token_contains_non_ascii' : 'token_too_short',
          tokenLength: candidate.length,
        },
      });
    }
    const res = await rubika(candidate, 'getMe');
    const info = (res.data ?? {}) as Record<string, unknown>;
    const bot = (info.bot ?? info) as Record<string, unknown>;
    return json({
      ok: res.ok,
      error: res.error,
      bot: {
        title: bot.title ?? bot.bot_title ?? null,
        username: bot.username ?? null,
      },
      // Surfaced in the panel so a rejected token can be diagnosed without
      // guessing: Rubika's own status/dev_message and the HTTP code.
      detail: {
        httpStatus: res.httpStatus,
        status: res.rawStatus ?? null,
        body: res.rawBody ?? null,
        tokenLength: candidate.length,
      },
    });
  }

  if (action === 'test') {
    if (!token) return json({ ok: false, error: 'no_token' }, 400);
    if (chats.length === 0) return json({ ok: false, error: 'no_chats' }, 400);
    const text = [
      'پیمانو | پیام آزمایشی',
      '',
      'اتصال ربات روبیکا به پنل مدیریت برقرار است.',
      `زمان: ${faTime(new Date().toISOString())}`,
    ].join('\n');
    const results = await sendTo(token, chats, text);
    return json({ ok: results.every((r) => r.ok), results });
  }

  if (action === 'discover') {
    if (!token) return json({ ok: false, error: 'no_token' }, 400);
    const res = await rubika(token, 'getUpdates', { limit: 25 });
    if (!res.ok) return json({ ok: false, error: res.error }, 400);

    const updates = Array.isArray((res.data as Record<string, unknown>)?.updates)
      ? ((res.data as Record<string, unknown>).updates as Record<string, unknown>[])
      : [];

    const seen = new Map<string, { chat_id: string; type: string; last_text: string | null }>();
    for (const update of updates) {
      const chatId = String(update.chat_id ?? '');
      if (!chatId) continue;
      const message = (update.new_message ?? {}) as Record<string, unknown>;
      seen.set(chatId, {
        chat_id: chatId,
        type: String(update.type ?? 'Unknown'),
        last_text: message.text ? String(message.text).slice(0, 80) : null,
      });
    }

    return json({ ok: true, chats: [...seen.values()] });
  }

  if (action === 'flush') {
    const limit = Math.min(Math.max(Number(body.limit ?? 10), 1), 25);
    const { data: pending } = await supabase
      .from('rubika_outbox')
      .select('id')
      .in('status', ['pending', 'failed'])
      .order('created_at', { ascending: true })
      .limit(limit);

    const results = [];
    for (const row of pending ?? []) {
      results.push({ id: row.id, ...(await dispatchOne(supabase, row.id as string)) });
    }
    return json({ ok: true, processed: results.length, results });
  }

  return json({ ok: false, error: 'unknown_action' }, 400);
});
