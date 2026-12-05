import type { ContractPayload, ContractSignature, ContractVersion, ContractParty } from './types';
import { formatMoney, faDate, faDateTime, faNum } from './utils';

export interface DocMeta {
  title: string;
  reference: string;
  version: number;
  createdAt?: string | null;
  signedAt?: string | null;
  statusLabel?: string;
  hash?: string | null;
  signatures?: ContractSignature[];
  parties?: ContractParty[];
  signerNames?: Record<string, string>;
}

export interface DocSection {
  title: string;
  rows: { label?: string; value: string }[];
  paragraphs?: string[];
}

export function buildSections(payload: ContractPayload): DocSection[] {
  const parties = payload.parties ?? {};
  const f = parties.first ?? {};
  const s = parties.second ?? {};
  const fin = payload.financial ?? {};
  const sections: DocSection[] = [];

  sections.push({
    title: '۱. طرفین قرارداد',
    rows: [
      { label: 'طرف اول', value: [f.full_name, f.role_title].filter(Boolean).join(' — ') || '—' },
      { label: 'ایمیل طرف اول', value: f.email || '—' },
      { label: 'طرف دوم', value: [s.full_name, s.role_title].filter(Boolean).join(' — ') || 'در انتظار پیوستن طرف دوم' },
      { label: 'ایمیل طرف دوم', value: s.email || '—' },
    ],
  });

  sections.push({
    title: '۲. موضوع و دامنه پروژه',
    rows: [
      { label: 'عنوان پروژه', value: payload.title || '—' },
      { label: 'شرح پروژه', value: payload.description || '—' },
      { label: 'دامنه خدمات', value: payload.scope || '—' },
      { label: 'تاریخ شروع', value: payload.start_date ? faDate(payload.start_date) : '—' },
      { label: 'مهلت تحویل', value: payload.deadline ? faDate(payload.deadline) : '—' },
      { label: 'تعداد بازبینی', value: payload.revisions ? faNum(payload.revisions) : '—' },
    ],
  });

  if (payload.deliverables?.length) {
    sections.push({
      title: '۳. تحویل‌شدنی‌ها',
      rows: [],
      paragraphs: payload.deliverables.filter(Boolean).map((d, i) => `${faNum(i + 1)}. ${d}`),
    });
  }

  sections.push({
    title: '۴. شرایط مالی',
    rows: [
      { label: 'مبلغ کل قرارداد', value: formatMoney(fin.amount, fin.currency || 'IRR') },
      { label: 'پیش‌پرداخت', value: formatMoney(fin.deposit, fin.currency || 'IRR') },
      { label: 'مهلت پرداخت', value: fin.payment_deadline ? faDate(fin.payment_deadline) : '—' },
      { label: 'شرایط پرداخت', value: fin.payment_terms || '—' },
      { label: 'هزینه‌های اضافی', value: fin.extra_costs || '—' },
    ],
    paragraphs: fin.installments?.length
      ? [
          'اقساط توافق‌شده:',
          ...fin.installments
            .filter((i) => i.title || i.amount)
            .map(
              (i, index) =>
                `${faNum(index + 1)}. ${i.title || 'قسط'} — ${formatMoney(i.amount, fin.currency || 'IRR')}${
                  i.due ? ` — سررسید ${faDate(i.due)}` : ''
                }`,
            ),
        ]
      : undefined,
  });

  const clauses = payload.clauses ?? [];
  if (clauses.length) {
    sections.push({
      title: '۵. شرایط و تعهدات',
      rows: clauses.map((c) => ({ label: c.title, value: c.body })),
    });
  }

  if (payload.extra_requirements) {
    sections.push({ title: '۶. الزامات تکمیلی', rows: [{ value: payload.extra_requirements }] });
  }

  if (payload.notes) {
    sections.push({ title: '۷. یادداشت‌های طرفین', rows: [{ value: payload.notes }] });
  }

  return sections;
}

export function contractTitle(payload: ContractPayload, fallback = 'قرارداد بدون عنوان'): string {
  return payload.title?.trim() || fallback;
}

export function summaryOf(payload: ContractPayload): string {
  return payload.description?.trim() || payload.scope?.trim() || 'بدون توضیح';
}

/** Human readable snapshot used to compute the immutable document hash. */
export function serializeForHash(version: Pick<ContractVersion, 'contract_id' | 'version' | 'payload'>): string {
  return JSON.stringify(
    { contract_id: version.contract_id, version: version.version, payload: version.payload },
    Object.keys(version.payload).sort() as never,
  );
}

export function signatureSummary(sig: ContractSignature, name?: string): string {
  return `${name ?? 'کاربر'} — ${faDateTime(sig.signed_at)}`;
}
