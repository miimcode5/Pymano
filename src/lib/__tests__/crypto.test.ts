import { describe, expect, it } from 'vitest'
import { buildChallenge, invitationToken, randomHex, sha256Hex } from '../crypto'

describe('hashing and tokens', () => {
  it('matches the FIPS SHA-256 vector for "abc"', async () => {
    expect(await sha256Hex('abc')).toBe(
      'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
    )
  })

  it('hashes unicode payloads deterministically', async () => {
    const a = await sha256Hex('پیمانو')
    const b = await sha256Hex('پیمانو')
    expect(a).toHaveLength(64)
    expect(a).toBe(b)
    expect(a).not.toBe(await sha256Hex('پیمانو '))
  })

  it('produces hex tokens of the requested byte length', () => {
    expect(randomHex(16)).toMatch(/^[0-9a-f]{32}$/)
    expect(invitationToken()).toMatch(/^[0-9a-f]{48}$/)
  })

  it('builds a four-part challenge phrase with a 3×2 digit block', () => {
    const parts = buildChallenge().split(' ')
    expect(parts).toHaveLength(4)
    expect(parts[3]).toMatch(/^\d{2}-\d{2}-\d{2}$/)
  })
})
