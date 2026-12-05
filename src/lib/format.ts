const faDigits = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹']

export function toFa(value: string | number): string {
  return String(value).replace(/\d/g, (d) => faDigits[Number(d)])
}

export function faNum(n: number | null | undefined): string {
  if (n === null || n === undefined || Number.isNaN(n)) return '—'
  return n.toLocaleString('fa-IR')
}

export function money(amount: number | null | undefined, currency: 'IRT' | 'IRR' = 'IRT'): string {
  if (amount === null || amount === undefined || Number.isNaN(amount)) return '—'
  const unit = currency === 'IRR' ? 'ریال' : 'تومان'
  return `${faNum(amount)} ${unit}`
}

const dateFmt = new Intl.DateTimeFormat('fa-IR', { year: 'numeric', month: 'long', day: 'numeric' })
const dateTimeFmt = new Intl.DateTimeFormat('fa-IR', {
  year: 'numeric',
  month: 'short',
  day: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
})

export function faDate(iso: string | null | undefined): string {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '—'
  return dateFmt.format(d)
}

export function faDateTime(iso: string | null | undefined): string {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '—'
  return dateTimeFmt.format(d)
}

export function relative(isoiso: string | null | undefined): string {
  if (!isoiso) return '—'
  const diff = Date.now() - new Date(isoiso).getTime()
  const m = Math.round(diff / 60000)
  if (m < 1) return 'همین حالا'
  if (m < 60) return `${toFa(m)} دقیقه پیش`
  const h = Math.round(m / 60)
  if (h < 24) return `${toFa(h)} ساعت پیش`
  const d = Math.round(h / 24)
  if (d < 30) return `${toFa(d)} روز پیش`
  return faDate(isoiso)
}

export function duration(ms: number): string {
  const total = Math.round(ms / 1000)
  return `${toFa(String(Math.floor(total / 60)).padStart(2, '0'))}:${toFa(String(total % 60).padStart(2, '0'))}`
}

export function toLatinDigits(input: string): string {
  return input
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
}

export function digitsOnly(input: string): string {
  return toLatinDigits(input).replace(/[^\d]/g, '')
}

export function shortHash(hash: string | null | undefined, len = 12): string {
  if (!hash) return '—'
  return hash.slice(0, len)
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).slice(0, 2)
  return parts.map((p) => p[0] ?? '').join('') || 'پ'
}
