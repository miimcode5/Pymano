import { describe, expect, it } from 'vitest'
import { canonicalContract, deriveContractStatus } from '../flow'
import { emptyContractData } from '../contracts'
import type { Contract, ContractSignature, VerificationStatus } from '../types'

function contract(overrides: Partial<Contract> = {}): Contract {
  const data = emptyContractData('logo-design', null)
  data.template_slug = 'logo-design'
  data.parties.first.name = 'سارا محمدی'
  data.parties.first.user_id = 'first-id'
  data.parties.first.title = 'کارفرما'
  data.parties.second.name = 'آرش رضایی'
  data.parties.second.user_id = 'second-id'
  data.parties.second.title = 'پیمانکار'
  return {
    id: 'c1',
    reference: 'PMN-1404-1001',
    owner_id: 'first-id',
    template_slug: 'logo-design',
    title: 'طراحی لوگو',
    status: 'awaiting_approval',
    version: 1,
    data,
    document_hash: null,
    created_at: '2026-01-01T00:00:00.000Z',
    updated_at: '2026-01-01T00:00:00.000Z',
    completed_at: null,
    ...overrides,
  }
}

function signature(role: 'first' | 'second', version = 1): ContractSignature {
  return {
    contract_id: 'c1',
    version,
    user_id: role === 'first' ? 'first-id' : 'second-id',
    role,
    document_hash: 'h',
    consent_version: 'v1',
    method: 'click_consent_plus_identity',
    signed_at: '2026-01-02T00:00:00.000Z',
  }
}

const verified = (value: VerificationStatus) => ({ 'first-id': value, 'second-id': value }) as Record<string, VerificationStatus>

describe('contract status machine', () => {
  it('keeps frozen statuses untouched', () => {
    expect(deriveContractStatus(contract({ status: 'draft' }), { verifications: {}, signatures: [] })).toBe('draft')
    expect(deriveContractStatus(contract({ status: 'completed' }), { verifications: {}, signatures: [] })).toBe('completed')
  })

  it('waits for the second party while they are unverified', () => {
    const ctx = { verifications: { 'first-id': 'approved', 'second-id': 'not_started' } as Record<string, VerificationStatus>, signatures: [] }
    expect(deriveContractStatus(contract(), ctx)).toBe('awaiting_second_party')
  })

  it('moves to review while a verification is submitted', () => {
    const ctx = { verifications: { 'first-id': 'submitted' } as Record<string, VerificationStatus>, signatures: [] }
    expect(deriveContractStatus(contract(), ctx)).toBe('under_review')
  })

  it('is ready for signature once both parties are approved', () => {
    expect(deriveContractStatus(contract(), { verifications: verified('approved'), signatures: [] })).toBe('awaiting_approval')
  })

  it('is partially approved after one signature', () => {
    expect(deriveContractStatus(contract(), { verifications: verified('approved'), signatures: [signature('first')] }))
      .toBe('partially_approved')
  })

  it('completes only with both signatures on the current version', () => {
    expect(deriveContractStatus(contract(), { verifications: verified('approved'), signatures: [signature('first'), signature('second')] }))
      .toBe('completed')
    expect(deriveContractStatus(contract(), { verifications: verified('approved'), signatures: [signature('first'), signature('second', 2)] }))
      .toBe('partially_approved')
  })
})

describe('canonical contract payload', () => {
  it('is stable for identical data and includes only enabled clauses', () => {
    const a = contract()
    const b = contract()
    b.data.clauses = b.data.clauses.map((c, i) => (i === 0 ? { ...c, enabled: false } : c))
    expect(canonicalContract(a)).toBe(canonicalContract(contract()))
    expect(canonicalContract(a)).not.toBe(canonicalContract(b))
  })

  it('changes when the version changes', () => {
    expect(canonicalContract(contract())).not.toBe(canonicalContract(contract({ version: 2 })))
  })
})
