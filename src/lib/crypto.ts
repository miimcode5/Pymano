export function randomHex(bytes = 16): string {
  const buf = new Uint8Array(bytes)
  crypto.getRandomValues(buf)
  return Array.from(buf, (b) => b.toString(16).padStart(2, '0')).join('')
}

export async function sha256Hex(input: string | ArrayBuffer): Promise<string> {
  const data = typeof input === 'string' ? new TextEncoder().encode(input) : input
  const digest = await crypto.subtle.digest('SHA-256', data)
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('')
}

const WORDS = [
  'پیمان',
  'همکاری',
  'طراحی',
  'هویت',
  'امضا',
  'تعهد',
  'خلاقیت',
  'اعتماد',
  'برند',
  'پروژه',
  'نمودار',
  'بسته‌بندی',
  'لوگو',
  'محتوای',
  'وب‌سایت',
  'تصویرسازی',
  'کیفیت',
  'زمان‌بندی',
  'تحویل',
  'مالکیت',
]

/** Human-readable, single-use verification challenge phrase (Persian). */
export function buildChallenge(): string {
  const pick = () => WORDS[Math.floor(Math.random() * WORDS.length)]
  const nums = Array.from({ length: 3 }, () => Math.floor(Math.random() * 90) + 10)
  return `${pick()} ${pick()} ${pick()} ${nums.join('-')}`
}

export function invitationToken(): string {
  return randomHex(24)
}

export function contractReference(seq: number): string {
  const year = new Date().toLocaleDateString('en-US', { year: 'numeric' })
  // Solar Hijri year for the reference code.
  const jalaliYear = new Date().toLocaleDateString('fa-IR', { year: 'numeric' }).replace(/\D/g, '')
  return `PMN-${jalaliYear || year}-${String(seq).padStart(4, '0')}`
}
