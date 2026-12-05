import { describe, expect, it } from 'vitest'
import { digitsOnly, duration, initials, money, shortHash, toFa, toLatinDigits } from '../format'

describe('Persian formatting helpers', () => {
  it('converts latin digits to Persian digits', () => {
    expect(toFa(1404)).toBe('۱۴۰۴')
    expect(toFa('PMN-1404')).toBe('PMN-۱۴۰۴')
  })

  it('normalises Persian and Arabic digits back to latin', () => {
    expect(toLatinDigits('۱۲۳۴۵۶۷۸۹۰')).toBe('1234567890')
    expect(toLatinDigits('٤٥٦')).toBe('456')
    expect(digitsOnly('کد ملی: ۰۰۱۲۳۴۵۶۷۸')).toBe('0012345678')
  })

  it('renders money with the correct unit', () => {
    expect(money(1500000, 'IRT')).toContain('تومان')
    expect(money(1500000, 'IRR')).toContain('ریال')
    expect(money(undefined)).toBe('—')
  })

  it('formats a media duration as mm:ss in Persian digits', () => {
    expect(duration(65000)).toBe('۰۱:۰۵')
  })

  it('builds initials and short hashes safely', () => {
    expect(initials('سارا محمدی')).toBe('سم')
    expect(initials('')).toBe('پ')
    expect(shortHash('abcdef0123456789', 6)).toBe('abcdef')
    expect(shortHash(null)).toBe('—')
  })
})
