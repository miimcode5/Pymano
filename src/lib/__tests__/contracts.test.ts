import { describe, expect, it } from 'vitest'
import { emptyContractData, remainingAmount, templateBySlug, validateContract } from '../contracts'

const profile = {
  id: 'u1',
  email: 'sara@example.com',
  first_name: 'سارا',
  last_name: 'محمدی',
  full_name: 'سارا محمدی',
  phone: '09120000000',
  city: 'تهران',
  avatar_seed: 'u1',
  role: 'user' as const,
  created_at: '',
  updated_at: '',
}

function completeData() {
  const data = emptyContractData('logo-design', profile)
  data.parties.second.name = 'آرش رضایی'
  data.parties.second.email = 'arash@example.com'
  data.project.title = 'طراحی لوگوی برند'
  data.project.description = 'طراحی نشانه اصلی، نسخه افقی و راهنمای کوتاه استفاده از لوگو.'
  data.project.deliverables = 'فایل وکتور، PNG و PDF'
  data.project.deadline = '2026-03-01'
  data.financial.amount = 120000000
  data.financial.installments = [{ label: 'قسط اول', amount: 60000000, due: '' }]
  return data
}

describe('contract drafting rules', () => {
  it('seeds the owner details from the profile', () => {
    const data = emptyContractData('logo-design', profile)
    expect(data.parties.first.name).toBe('سارا محمدی')
    expect(data.parties.first.user_id).toBe('u1')
    expect(data.clauses.length).toBeGreaterThan(3)
  })

  it('accepts a fully completed contract', () => {
    expect(validateContract(completeData())).toEqual([])
  })

  it('reports each missing requirement with its wizard step', () => {
    const issues = validateContract(emptyContractData('logo-design', profile))
    const steps = new Set(issues.map((i) => i.step))
    expect(steps.has(1)).toBe(true)
    expect(steps.has(2)).toBe(true)
    expect(steps.has(3)).toBe(true)
    expect(issues.some((i) => i.message.includes('ایمیل'))).toBe(true)
  })

  it('rejects a deposit larger than the total amount', () => {
    const data = completeData()
    data.financial.deposit = data.financial.amount + 1
    expect(validateContract(data).some((i) => i.step === 3)).toBe(true)
  })

  it('computes what is still unscheduled', () => {
    expect(remainingAmount(completeData())).toBe(60000000)
    expect(remainingAmount(emptyContractData('logo-design', profile))).toBe(0)
  })

  it('falls back to the generic template for unknown slugs', () => {
    expect(templateBySlug('does-not-exist').slug).toBe('custom')
  })
})
