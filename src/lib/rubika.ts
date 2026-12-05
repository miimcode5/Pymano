import { supabase } from '@/lib/supabase';

/**
 * Rubika bot integration.
 *
 * The browser never talks to botapi.rubika.ir and never calls the edge function
 * from the admin panel: every action goes through PostgREST RPCs on the same
 * connection the rest of the app already uses (browsers on filtered networks
 * often fail to reach the functions sub-path).
 *
 * Flow: `admin_rubika_enqueue` asks pg_net to fire the request, then
 * `admin_rubika_result` is polled until Rubika answers. The bot token stays on
 * the server; the panel only ever sees the last four characters.
 */

export type RubikaChat = { chat_id: string; label?: string | null };

export type RubikaConfig = {
  enabled: boolean;
  chats: RubikaChat[];
  hasToken: boolean;
  tokenHint: string | null;
  updatedAt: string | null;
};

export type RubikaOutboxRow = {
  id: string;
  event: string;
  status: 'pending' | 'sent' | 'failed' | 'skipped';
  attempts: number;
  error: string | null;
  created_at: string;
  sent_at: string | null;
};

export type RubikaDetail = {
  httpStatus: number;
  status: string | null;
  body: string | null;
  tokenLength: number;
};

export type RubikaCheckResult = {
  ok: boolean;
  error?: string;
  bot?: { title?: string | null; username?: string | null };
  detail: RubikaDetail;
};

/** Mirrors the server-side sanitiser: pasted tokens carry invisible marks. */
export const sanitizeRubikaToken = (value: string) =>
  value.replace(/[\u200b-\u200f\u202a-\u202e\ufeff]/g, '').replace(/[\s"'`]/g, '');

const ERROR_TEXT: Record<string, string> = {
  missing_token: 'توکنی برای بررسی وجود ندارد.',
  invalid_token: 'نشست شما منقضی شده است؛ یک بار خارج و دوباره وارد شوید.',
  forbidden: 'این حساب دسترسی مدیر ندارد.',
  no_token: 'اول توکن ربات را ذخیره کنید.',
  no_chats: 'اول حداقل یک گیرنده اضافه کنید.',
  unknown_action: 'درخواست نامعتبر بود.',
  bad_method: 'درخواست نامعتبر بود.',
  timeout: 'روبیکا در زمان مجاز پاسخ نداد؛ دوباره تلاش کنید.',
  token_malformed: 'قالب توکن درست نیست؛ فقط خودِ توکن را از BotFather کپی کنید.',
  network_error: 'ارتباط با سرور برقرار نشد.',
  bad_response: 'پاسخ روبیکا ناقص یا نامعتبر بود؛ دوباره تلاش کنید.',
};

export class RubikaError extends Error {
  code: string;
  constructor(code: string, message?: string) {
    super(message || ERROR_TEXT[code] || code);
    this.code = code;
  }
}

type RpcEnvelope = { ok?: boolean; error?: string; detail?: RubikaDetail };
type ResultEnvelope = {
  ok?: boolean;
  error?: string;
  ready?: boolean;
  http?: number;
  content?: string | null;
  error_msg?: string | null;
};

function assertOk(data: unknown): RpcEnvelope {
  const payload = (data ?? {}) as RpcEnvelope;
  if (!payload.ok) throw new RubikaError(payload.error ?? 'unknown_error');
  return payload;
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Polls pg_net until Rubika's answer lands (the request leaves on commit). */
async function pollResult(requestId: number, timeoutMs = 12000): Promise<ResultEnvelope> {
  const started = Date.now();

  while (Date.now() - started < timeoutMs) {
    const { data, error } = await supabase.rpc('admin_rubika_result', { p_request: requestId });
    if (error) throw new RubikaError('network_error', error.message);

    const payload = (data ?? {}) as ResultEnvelope;
    if (!payload.ok) throw new RubikaError(payload.error ?? 'unknown_error');
    if (payload.ready) return payload;

    await sleep(450);
  }

  throw new RubikaError('timeout');
}

async function enqueue(method: 'getMe' | 'getUpdates' | 'sendMessage', payload: Record<string, unknown> = {}, token?: string) {
  const { data, error } = await supabase.rpc('admin_rubika_enqueue', {
    p_method: method,
    p_payload: payload,
    p_token: token ? sanitizeRubikaToken(token) : null,
  });

  if (error) throw new RubikaError('network_error', error.message);
  const envelope = assertOk(data) as RpcEnvelope & { request_id?: number; token_length?: number };
  return envelope;
}

function parseContent(content: string | null | undefined): Record<string, unknown> | null {
  if (!content) return null;
  try {
    return JSON.parse(content) as Record<string, unknown>;
  } catch {
    return null;
  }
}

/* ------------------------------- config ---------------------------------- */

export async function rubikaConfig(): Promise<RubikaConfig> {
  const { data, error } = await supabase.rpc('admin_rubika_get');
  if (error) throw new RubikaError('network_error', error.message);

  const payload = assertOk(data) as RpcEnvelope & {
    enabled: boolean;
    chats: RubikaChat[];
    has_token: boolean;
    token_hint: string | null;
    updated_at: string | null;
  };

  return {
    enabled: Boolean(payload.enabled),
    chats: Array.isArray(payload.chats) ? payload.chats.filter((c) => c?.chat_id) : [],
    hasToken: Boolean(payload.has_token),
    tokenHint: payload.token_hint ?? null,
    updatedAt: payload.updated_at ?? null,
  };
}

export async function rubikaSave(input: { token?: string; chats?: RubikaChat[]; enabled?: boolean }) {
  const { data, error } = await supabase.rpc('admin_rubika_set', {
    p_token: input.token ? sanitizeRubikaToken(input.token) || null : null,
    p_chats: input.chats ?? null,
    p_enabled: input.enabled ?? null,
  });
  if (error) throw new RubikaError('network_error', error.message);
  assertOk(data);
}

export async function rubikaClearToken() {
  const { data, error } = await supabase.rpc('admin_rubika_clear_token');
  if (error) throw new RubikaError('network_error', error.message);
  assertOk(data);
}

export async function rubikaOutbox(limit = 20): Promise<RubikaOutboxRow[]> {
  const { data, error } = await supabase.rpc('admin_rubika_outbox', { p_limit: limit });
  if (error) throw new RubikaError('network_error', error.message);
  const payload = assertOk(data) as RpcEnvelope & { rows: RubikaOutboxRow[] };
  return payload.rows ?? [];
}

export async function rubikaFlush(limit = 10): Promise<number> {
  const { data, error } = await supabase.rpc('admin_rubika_flush', { p_limit: limit });
  if (error) throw new RubikaError('network_error', error.message);
  const payload = assertOk(data) as RpcEnvelope & { processed?: number };
  return payload.processed ?? 0;
}

/* ------------------------------- actions --------------------------------- */

export async function rubikaCheckToken(token: string): Promise<RubikaCheckResult> {
  const clean = sanitizeRubikaToken(token);
  const envelope = await enqueue('getMe', {}, clean);
  const tokenLength = envelope.token_length ?? clean.length;

  const result = await pollResult(envelope.request_id!);
  const body = parseContent(result.content);
  if (!body) throw new RubikaError('bad_response');
  const status = typeof body.status === 'string' ? body.status : null;
  const bot = (body.data as Record<string, unknown> | undefined)?.bot as Record<string, unknown> | undefined;

  return {
    ok: status === 'OK',
    error: status === 'OK' ? undefined : String(body?.dev_message ?? status ?? result.error_msg ?? 'rejected'),
    bot: { title: (bot?.title as string) ?? (bot?.bot_title as string) ?? null, username: (bot?.username as string) ?? null },
    detail: {
      httpStatus: result.http ?? 0,
      status,
      body: (result.content ?? '').slice(0, 300) || null,
      tokenLength,
    },
  };
}

export async function rubikaSendTest(): Promise<{ ok: boolean; results: { chat_id: string; ok: boolean; error?: string }[] }> {
  const config = await rubikaConfig();
  if (!config.hasToken) throw new RubikaError('no_token');
  if (config.chats.length === 0) throw new RubikaError('no_chats');

  const text = 'پیمانو | پیام آزمایشی\n\nاتصال ربات روبیکا به پنل مدیریت برقرار است.';
  const results: { chat_id: string; ok: boolean; error?: string }[] = [];

  for (const chat of config.chats.slice(0, 5)) {
    try {
      const envelope = await enqueue('sendMessage', { chat_id: chat.chat_id, text });
      const result = await pollResult(envelope.request_id!);
      const body = parseContent(result.content);
      const status = typeof body?.status === 'string' ? (body.status as string) : null;
      results.push({
        chat_id: chat.chat_id,
        ok: status === 'OK',
        error: status === 'OK' ? undefined : String(body?.dev_message ?? status ?? result.error_msg ?? 'rejected'),
      });
    } catch (err) {
      results.push({ chat_id: chat.chat_id, ok: false, error: err instanceof Error ? err.message : 'error' });
    }
  }

  return { ok: results.length > 0 && results.every((r) => r.ok), results };
}

export async function rubikaDiscover(): Promise<{ chat_id: string; type: string; last_text: string | null }[]> {
  const envelope = await enqueue('getUpdates', { limit: 25 });
  const result = await pollResult(envelope.request_id!);
  const body = parseContent(result.content);
  if (!body) throw new RubikaError('bad_response');
  const status = typeof body.status === 'string' ? body.status : null;

  if (status !== 'OK') throw new RubikaError('unknown_error', String(body?.dev_message ?? status ?? result.error_msg ?? 'rejected'));

  const updates = Array.isArray((body?.data as Record<string, unknown> | undefined)?.updates)
    ? ((body?.data as Record<string, unknown>).updates as Record<string, unknown>[])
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

  return [...seen.values()];
}
