import { buildClauses, CONTRACT_TEMPLATES } from './templates'
import type { ContractData, Profile } from './types'

export function templateBySlug(slug: string) {
  return CONTRACT_TEMPLATES.find((t) => t.slug === slug) ?? CONTRACT_TEMPLATES[CONTRACT_TEMPLATES.length - 1]
}

export function emptyContractData(slug: string, profile: Profile | null): ContractData {
  const template = templateBySlug(slug)
  return {
    template_slug: template.slug,
    project: {
      title: '',
      description: '',
      scope: '',
      deliverables: '',
      revisions: '2',
      start_date: '',
      deadline: '',
      notes: '',
    },
    financial: {
      amount: 0,
      currency: 'IRT',
      deposit: 0,
      installments: [{ label: 'قسط اول', amount: 0, due: '' }],
      method: 'کارت به کارت / انتقال بانکی',
      terms: '۵۰٪ پیش از شروع و ۵۰٪ پس از تحویل نهایی',
      extra: 0,
    },
    clauses: buildClauses(template.default_clauses),
    parties: {
      first: {
        role: 'first',
        name: profile?.full_name ?? '',
        email: profile?.email ?? '',
        phone: profile?.phone ?? '',
        user_id: profile?.id ?? null,
        title: 'کارفرما',
      },
      second: {
        role: 'second',
        name: '',
        email: '',
        phone: '',
        user_id: null,
        title: 'پیمانکار',
      },
    },
  }
}

export interface ValidationIssue {
  step: number
  message: string
}

export function validateContract(data: ContractData): ValidationIssue[] {
  const issues: ValidationIssue[] = []
  if (data.parties.second.name.trim().length < 3) {
    issues.push({ step: 1, message: 'نام طرف دوم قرارداد را وارد کنید.' })
  }
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(data.parties.second.email)) {
    issues.push({ step: 1, message: 'ایمیل معتبر طرف دوم الزامی است تا دعوت‌نامه ارسال شود.' })
  }
  if (data.project.title.trim().length < 3) {
    issues.push({ step: 2, message: 'عنوان پروژه را وارد کنید.' })
  }
  if (data.project.description.trim().length < 20) {
    issues.push({ step: 2, message: 'شرح پروژه باید حداقل ۲۰ نویسه باشد.' })
  }
  if (data.project.deliverables.trim().length < 5) {
    issues.push({ step: 2, message: 'تحویل‌شدنی‌های پروژه را مشخص کنید.' })
  }
  if (!data.project.deadline) {
    issues.push({ step: 2, message: 'مهلت تحویل پروژه را انتخاب کنید.' })
  }
  if (data.financial.amount <= 0) {
    issues.push({ step: 3, message: 'مبلغ کل قرارداد باید بزرگ‌تر از صفر باشد.' })
  }
  if (data.financial.deposit > data.financial.amount) {
    issues.push({ step: 3, message: 'پیش‌پرداخت نمی‌تواند بیشتر از مبلغ کل باشد.' })
  }
  if (!data.clauses.some((c) => c.enabled)) {
    issues.push({ step: 4, message: 'حداقل یک بند قرارداد باید فعال باشد.' })
  }
  return issues
}

export function remainingAmount(data: ContractData): number {
  const installments = data.financial.installments.reduce((sum, i) => sum + (Number(i.amount) || 0), 0)
  return Math.max(0, data.financial.amount - installments)
}
