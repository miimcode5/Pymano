/**
 * DORMANT: the SMS surfaces were removed from the UI on the owner's request —
 * admin sign-in uses mobile number + password. The server side
 * (supabase/functions/sms + the otp_* SQL helpers) is kept so the feature can be
 * switched back on by adding a Kavenegar key and re-importing these helpers.
 */
import { supabase } from './supabase';

/**
 * Client for the `sms` edge function (Kavenegar).
 * Business failures come back as `{ ok: false, error }` with HTTP 200 so the UI
 * can show a Persian message without treating them as network crashes.
 */

export type OtpPurpose = 'admin_login' | 'verify_phone';
export type ContractSmsKind = 'invitation' | 'signed' | 'completed';

export type OtpRequestResult = {
  ok: boolean;
  sent?: boolean;
  ttl?: number;
  error?: string;
  message?: string;
  detail?: string;
};

export type OtpVerifyResult = {
  ok: boolean;
  verified?: boolean;
  token_hash?: string;
  role?: string | null;
  error?: string;
  remaining?: number;
};

const ERRORS: Record<string, string> = {
  invalid_phone: 'شماره موبایل معتبر نیست. نمونه درست: ۰۹۱۲۱۲۳۴۵۶۷',
  auth_required: 'برای این کار باید وارد حساب شوید.',
  no_user: 'حسابی برای این درخواست پیدا نشد.',
  too_many_requests: 'تعداد درخواست کد زیاد شده است. کمی بعد دوباره تلاش کنید.',
  no_code: 'کدی برای این شماره فعال نیست. دوباره درخواست کد بدهید.',
  expired: 'کد منقضی شده است. کد تازه بگیرید.',
  too_many_attempts: 'تعداد تلاش‌های نادرست زیاد شد. کد تازه بگیرید.',
  invalid_code: 'کد واردشده درست نیست.',
  sms_not_configured: 'سرویس پیامک هنوز روی سرور تنظیم نشده است.',
  signin_failed: 'ورود خودکار انجام نشد. یک‌بار با رمز عبور وارد شوید.',
  no_account: 'برای این شماره حساب فعالی پیدا نشد.',
  unknown_purpose: 'درخواست نامعتبر است.',
  server_error: 'خطای سرور. کمی بعد دوباره تلاش کنید.',
};

export function smsErrorMessage(code?: string, remaining?: number): string {
  if (!code) return 'ارسال پیامک ناموفق بود.';
  if (code === 'invalid_code' && typeof remaining === 'number' && remaining > 0) {
    return `کد واردشده درست نیست. ${remaining} تلاش دیگر باقی است.`;
  }
  return ERRORS[code] ?? 'انجام این درخواست ممکن نشد.';
}

async function invoke<T>(body: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.functions.invoke('sms', { body });
  if (error) {
    // A missing function or a cold-start failure lands here.
    throw new Error('ارتباط با سرویس پیامک برقرار نشد. چند دقیقه دیگر دوباره تلاش کنید.');
  }
  return data as T;
}

export async function smsHealth() {
  return invoke<{ ok: boolean; configured: boolean; template: boolean; sender: boolean; devMode: boolean }>(
    { action: 'health' },
  );
}

export async function requestOtp(phone: string, purpose: OtpPurpose) {
  const data = await invoke<OtpRequestResult>({ action: 'otp_request', phone, purpose });
  if (!data?.ok) {
    throw new Error(data?.message ?? smsErrorMessage(data?.error));
  }
  return data;
}

export async function verifyOtp(phone: string, purpose: OtpPurpose, code: string) {
  const data = await invoke<OtpVerifyResult>({ action: 'otp_verify', phone, purpose, code });
  if (!data?.ok) {
    throw new Error(smsErrorMessage(data?.error, data?.remaining));
  }
  return data;
}

/** Fire-and-forget contract notification; never blocks the user's action. */
export async function notifyContractSms(contractId: string, kind: ContractSmsKind) {
  try {
    return await invoke<{ ok: boolean; sent: number; skipped: number }>({ action: 'notify', contractId, kind });
  } catch {
    return { ok: false, sent: 0, skipped: 0 };
  }
}
