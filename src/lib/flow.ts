import { sha256Hex } from './crypto'
import type { Contract, ContractSignature, ContractStatus, VerificationStatus } from './types'

/** Canonical serialization used for the integrity hash of a contract version.
 *  The same bytes produce the same SHA-256 in the browser and in the admin
 *  review screen, so anyone can re-verify a signed version. */
export function canonicalContract(contract: Contract): string {
  const d = contract.data
  const payload = {
    reference: contract.reference,
    version: contract.version,
    template: d.template_slug,
    project: d.project,
    financial: d.financial,
    clauses: d.clauses.filter((c) => c.enabled).map((c) => ({ title: c.title, body: c.body })),
    parties: {
      first: { role: d.parties.first.role, name: d.parties.first.name, title: d.parties.first.title },
      second: { role: d.parties.second.role, name: d.parties.second.name, title: d.parties.second.title },
    },
  }
  return JSON.stringify(payload)
}

export async function documentFingerprint(contract: Contract): Promise<string> {
  return sha256Hex(canonicalContract(contract))
}

export interface FlowState {
  verifications: Record<string, VerificationStatus>
  signatures: ContractSignature[]
}

/** Explicit state machine — only these transitions are produced by the app. */
export function deriveContractStatus(contract: Contract, ctx: FlowState): ContractStatus {
  const frozen: ContractStatus[] = ['draft', 'completed', 'cancelled', 'expired', 'rejected']
  if (frozen.includes(contract.status)) return contract.status

  const first = contract.data.parties.first
  const second = contract.data.parties.second
  const firstStatus = first.user_id ? ctx.verifications[first.user_id] : undefined
  const secondStatus = second.user_id ? ctx.verifications[second.user_id] : undefined

  const signed = ctx.signatures.filter((s) => s.version === contract.version)
  const firstSigned = signed.some((s) => s.role === 'first')
  const secondSigned = signed.some((s) => s.role === 'second')

  if (second.user_id && firstSigned && secondSigned) return 'completed'

  const bothVerified = firstStatus === 'approved' && secondStatus === 'approved'
  if (bothVerified) return firstSigned || secondSigned ? 'partially_approved' : 'awaiting_approval'

  if (firstStatus === 'approved' && !second.user_id) return 'awaiting_second_party'
  if (firstStatus === 'approved' && secondStatus !== 'approved') return 'awaiting_second_party'

  if (
    firstStatus === 'under_review' ||
    firstStatus === 'submitted' ||
    secondStatus === 'under_review' ||
    secondStatus === 'submitted'
  ) {
    return 'under_review'
  }

  return 'awaiting_verification'
}

export const CONTRACT_STATUS_LABEL: Record<ContractStatus, string> = {
  draft: 'پیش‌نویس',
  awaiting_verification: 'در انتظار احراز هویت',
  under_review: 'در حال بررسی کارشناسان',
  awaiting_second_party: 'در انتظار طرف دوم',
  awaiting_approval: 'آماده تأیید نهایی',
  partially_approved: 'تأیید ناقص',
  completed: 'تکمیل‌شده',
  rejected: 'رد شده',
  cancelled: 'لغو شده',
  expired: 'منقضی',
}

export const VERIFICATION_STATUS_LABEL: Record<VerificationStatus, string> = {
  not_started: 'شروع نشده',
  profile_incomplete: 'پروفایل ناقص',
  waiting_for_submission: 'در انتظار ارسال',
  submitted: 'ارسال‌شده',
  under_review: 'در حال بررسی',
  approved: 'تأیید شده',
  rejected: 'رد شده',
  resubmission_required: 'نیازمند ارسال مجدد',
}

export const STATUS_TONE: Record<string, 'neutral' | 'pending' | 'ok' | 'danger' | 'warn'> = {
  draft: 'neutral',
  awaiting_verification: 'warn',
  under_review: 'pending',
  awaiting_second_party: 'pending',
  awaiting_approval: 'pending',
  partially_approved: 'warn',
  completed: 'ok',
  rejected: 'danger',
  cancelled: 'neutral',
  expired: 'neutral',
  not_started: 'neutral',
  profile_incomplete: 'warn',
  waiting_for_submission: 'warn',
  submitted: 'pending',
  approved: 'ok',
  resubmission_required: 'warn',
}
