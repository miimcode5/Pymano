import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const FA_DIGITS = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];

/** Convert Latin digits to Persian digits (display only). */
export function faNum(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return '';
  return String(value).replace(/\d/g, (d) => FA_DIGITS[Number(d)]);
}

/** Keep numerals in Latin form for inputs, strip Persian digits typed by users. */
export function toLatinDigits(value: string): string {
  return value
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)));
}

export function digitsOnly(value: string): string {
  return toLatinDigits(value).replace(/\D/g, '');
}

export function formatMoney(value: number | string | null | undefined, currency = 'IRR'): string {
  if (value === null || value === undefined || value === '') return '—';
  const n = typeof value === 'string' ? Number(toLatinDigits(value).replace(/[^\d.-]/g, '')) : value;
  if (!Number.isFinite(n)) return '—';
  const label = currency === 'IRR' ? 'تومان' : currency === 'IRT' ? 'تومان' : currency;
  return `${faNum(n.toLocaleString('en-US'))} ${label}`;
}

export function parseAmount(value: string | null | undefined): number | null {
  if (!value) return null;
  const n = Number(toLatinDigits(value).replace(/[^\d.-]/g, ''));
  return Number.isFinite(n) && n > 0 ? n : null;
}

const dateFmt = new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
  year: 'numeric',
  month: 'long',
  day: 'numeric',
});
const dateTimeFmt = new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
  year: 'numeric',
  month: 'long',
  day: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});
const timeFmt = new Intl.DateTimeFormat('fa-IR', { hour: '2-digit', minute: '2-digit' });

export function faDate(value?: string | Date | null): string {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return dateFmt.format(d);
}

export function faDateTime(value?: string | Date | null): string {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return dateTimeFmt.format(d);
}

export function faTime(value?: string | Date | null): string {
  if (!value) return '';
  const d = new Date(value);
  return timeFmt.format(d);
}

export function relativeTime(value?: string | null): string {
  if (!value) return '';
  const diff = Date.now() - new Date(value).getTime();
  const min = Math.round(diff / 60000);
  if (min < 1) return 'همین حالا';
  if (min < 60) return `${faNum(min)} دقیقه پیش`;
  const hours = Math.round(min / 60);
  if (hours < 24) return `${faNum(hours)} ساعت پیش`;
  const days = Math.round(hours / 24);
  if (days < 30) return `${faNum(days)} روز پیش`;
  return faDate(value);
}

export function daysLeft(value?: string | null): number {
  if (!value) return 0;
  return Math.ceil((new Date(value).getTime() - Date.now()) / 86400000);
}

export function initials(name?: string | null): string {
  if (!name) return '؟';
  const parts = name.trim().split(/\s+/).slice(0, 2);
  return parts.map((p) => p[0] ?? '').join('');
}

export async function sha256Hex(input: string): Promise<string> {
  const data = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function randomId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

export function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function truncate(text: string, max = 80): string {
  return text.length > max ? `${text.slice(0, max)}…` : text;
}

/** Minimal debounce with cancel support — used by the contract autosave. */
export function debounce<T extends (...args: never[]) => void>(fn: T, wait = 900) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const wrapped = (...args: Parameters<T>) => {
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => fn(...args), wait);
  };
  wrapped.cancel = () => timer && clearTimeout(timer);
  return wrapped;
}

export function formatBytes(bytes: number): string {
  if (!bytes) return '۰ مگابایت';
  const mb = bytes / (1024 * 1024);
  if (mb < 1) return `${faNum((bytes / 1024).toFixed(0))} کیلوبایت`;
  return `${faNum(mb.toFixed(1))} مگابایت`;
}

export function relativeUrl(path: string): string {
  const base = import.meta.env.BASE_URL || '/';
  const clean = path.replace(/^\/+/, '');
  return `${base.replace(/\/$/, '')}/${clean}`;
}

/**
 * Normalises a Persian name so a typed confirmation can be compared with the
 * name stored server-side: Arabic/Persian letter variants are unified and
 * spaces, ZWNJ, punctuation and diacritics are dropped.
 */
export function normalizeFaName(raw: string | null | undefined): string {
  return (raw ?? '')
    .replace(/\u064a/g, '\u06cc')
    .replace(/\u0643/g, '\u06a9')
    .replace(/\u0629/g, '\u0647')
    .replace(/[\u200c\u200d\u200e\u200f\u00a0]/g, '')
    .replace(/[\u064b-\u065f\u0670]/g, '')
    .replace(/[\s.\-\u060c,]/g, '')
    .trim();
}

/** The exact consent sentence a signer must accept, rebuilt identically on the server. */
export function contractDeclaration(name: string, referenceCode: string): string {
  return `اینجانب ${name} تأیید می‌کنم که تمامی بندهای قرارداد به شماره ${referenceCode} را خوانده‌ام، از مفاد آن آگاهم و با امضای الکترونیکی آن موافقت می‌کنم.`;
}

/** Same voice as the signing declaration, but with no mention of a contract. */
export function identityDeclaration(name: string): string {
  return `اینجانب ${name} تأیید می‌کنم که اطلاعات و مدارک ارائه‌شده متعلق به خودم است، صحیح است و از پیامدهای ارائه اطلاعات نادرست آگاهم.`;
}

/** Kept for existing call sites. */
export const declarationText = contractDeclaration;

/** Mirrors the SQL helper: returns 98XXXXXXXXXX for a valid Iranian mobile number. */
export function normalizePhone(raw: string | null | undefined): string | null {
  const digits = toLatinDigits(raw ?? '').replace(/\D/g, '');
  if (/^09\d{9}$/.test(digits)) return `98${digits.slice(1)}`;
  if (/^9\d{9}$/.test(digits)) return `98${digits}`;
  if (/^989\d{9}$/.test(digits)) return digits;
  if (/^00989\d{9}$/.test(digits)) return digits.slice(2);
  return null;
}

/** Human readable Iranian mobile number: 0912 345 6789 */
export function prettyPhone(raw: string | null | undefined): string {
  const normalized = normalizePhone(raw);
  if (!normalized) return raw?.trim() || '—';
  return `0${normalized.slice(2)}`;
}
