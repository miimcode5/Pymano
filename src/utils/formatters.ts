// Persian Number & Currency Formatters

const PERSIAN_DIGITS = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];

export function toPersianDigits(input: number | string | undefined | null): string {
  if (input === undefined || input === null) return '';
  const str = input.toString();
  return str.replace(/\d/g, (d) => PERSIAN_DIGITS[parseInt(d, 10)]);
}

export function formatPriceTomans(amount: number | string | undefined | null): string {
  if (!amount && amount !== 0) return '۰ تومان';
  const num = typeof amount === 'string' ? parseInt(amount.replace(/\D/g, ''), 10) || 0 : amount;
  const formatted = num.toLocaleString('en-US');
  return `${toPersianDigits(formatted)} تومان`;
}

export function formatJalaliDate(dateInput?: string | Date): string {
  const date = dateInput ? new Date(dateInput) : new Date();
  try {
    const formatter = new Intl.DateTimeFormat('fa-IR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
    return formatter.format(date);
  } catch {
    return '۱۴۰۵/۰۹/۱۵';
  }
}

export function formatShortJalaliDate(dateInput?: string | Date): string {
  const date = dateInput ? new Date(dateInput) : new Date();
  try {
    const formatter = new Intl.DateTimeFormat('fa-IR', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
    return formatter.format(date);
  } catch {
    return '۱۴۰۵/۰۹/۱۵';
  }
}

export function formatNationalId(id: string): string {
  if (!id) return '';
  const clean = id.replace(/\D/g, '');
  if (clean.length === 10) {
    return toPersianDigits(`${clean.slice(0, 3)}-${clean.slice(3, 9)}-${clean.slice(9)}`);
  }
  return toPersianDigits(clean);
}

export function formatPhoneNumber(phone: string): string {
  if (!phone) return '';
  const clean = phone.replace(/\D/g, '');
  if (clean.length === 11 && clean.startsWith('09')) {
    return toPersianDigits(`${clean.slice(0, 4)} ${clean.slice(4, 7)} ${clean.slice(7)}`);
  }
  return toPersianDigits(phone);
}
