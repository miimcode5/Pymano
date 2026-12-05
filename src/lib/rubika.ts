import { supabase } from '@/lib/supabase';

/**
 * Rubika bot integration — the token never comes back to the browser.
 * Everything below is either an admin-only SECURITY DEFINER RPC or a call to
 * the `rubika` edge function, which checks the caller is an admin as well.
 */

export type RubikaChat = { chat_id: string; label?: string | null };

/** Mirrors the server-side sanitiser: pasted tokens carry invisible marks. */
export const sanitizeRubikaToken = (value: string) =>
  value.replace(/[\u200b-\u200f\u202a-\u202e\ufeff]/g, '').replace(/[\s"'`]/g, '');

const ERROR_TEXT: Record<string, string> = {
  missing_token: 'نشست شما به سرور نرسید؛ یک بار خارج و دوباره وارد شوید.',
  invalid_token: 'نشست شما منقضی شده است؛ یک بار خارج و دوباره وارد شوید.',
  forbidden: 'این حساب دسترسی مدیر ندارد.',
  no_token: 'اول توکن ربات را ذخیره کنید.',
  no_chats: 'اول حداقل یک گیرنده اضافه کنید.',
  unknown_action: 'درخواست نامعتبر بود.',
  token_malformed: 'قالب توکن درست نیست؛ فقط خودِ توکن را از BotFather کپی کنید (نه متن پیام را).',
};

export class RubikaError extends Error {
  code: string;
  constructor(code: string, message?: string) {
    super(message || ERROR_TEXT[code] || code);
    this.code = code;
  }
}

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

type RpcPayload = { ok?: boolean; error?: string };

function unwrap<T>(data: unknown): T {
  const payload = (data ?? {}) as RpcPayload;
  if (!payload.ok) throw new Error(payload.error ?? 'خطای نامشخص');
  return payload as T;
}

export async function rubikaConfig(): Promise<RubikaConfig> {
  const { data, error } = await supabase.rpc('admin_rubika_get');
  if (error) throw new Error(error.message);

  const payload = unwrap<RpcPayload & { enabled: boolean; chats: RubikaChat[]; has_token: boolean; token_hint: string | null; updated_at: string | null }>(data);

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
  if (error) throw new Error(error.message);
  unwrap(data);
}

export async function rubikaClearToken() {
  const { data, error } = await supabase.rpc('admin_rubika_clear_token');
  if (error) throw new Error(error.message);
  unwrap(data);
}

export async function rubikaOutbox(limit = 20): Promise<RubikaOutboxRow[]> {
  const { data, error } = await supabase.rpc('admin_rubika_outbox', { p_limit: limit });
  if (error) throw new Error(error.message);
  const payload = unwrap<RpcPayload & { rows: RubikaOutboxRow[] }>(data);
  return payload.rows ?? [];
}

/** Calls the edge function with the caller's JWT; the function re-checks admin. */
export async function rubikaInvoke<T = Record<string, unknown>>(
  action: 'validate' | 'test' | 'discover' | 'flush',
  body: Record<string, unknown> = {},
): Promise<T> {
  const { data, error } = await supabase.functions.invoke('rubika', {
    body: { action, ...body },
  });

  if (error) {
    // FunctionsHttpError carries the response body — surface the server's code
    // so the panel can tell «توکن نامعتبر» apart from «نشست منقضی شده».
    const context = (error as { context?: { json?: () => Promise<unknown> } }).context;
    if (context?.json) {
      try {
        const payload = (await context.json()) as { error?: string };
        if (payload?.error) throw new RubikaError(payload.error);
      } catch (inner) {
        if (inner instanceof RubikaError) throw inner;
      }
    }
    throw new RubikaError('network_error', error.message);
  }

  return data as T;
}
