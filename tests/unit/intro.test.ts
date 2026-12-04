import { describe, it, expect } from 'vitest'
import { shouldPlayIntro, groupGlyphs } from '../../app/utils/intro'

describe('shouldPlayIntro', () => {
  it('plays on the first visit of the session', () => {
    expect(shouldPlayIntro(null, false)).toBe(true)
  })
  it('does not play again in the same session', () => {
    expect(shouldPlayIntro('1', false)).toBe(false)
  })
  it('never plays with reduced motion', () => {
    expect(shouldPlayIntro(null, true)).toBe(false)
  })
})

describe('groupGlyphs', () => {
  const sp = (d: string, minX: number, maxX: number) => ({ d, minX, maxX })

  it('merges an accent that sits over a letter into that letter', () => {
    // A, then an accent fully inside A's x-range, then B
    const out = groupGlyphs([sp('A', 10, 30), sp('acc', 18, 26), sp('B', 40, 60)], 2)
    expect(out).toEqual(['A acc', 'B'])
  })

  it('returns one group per letter, left to right, for CÁBALA-like input', () => {
    const input = [
      sp('L', 200, 230), sp('C', 0, 30), sp('A1', 40, 70), sp('acc', 50, 62),
      sp('B', 80, 110), sp('A2', 120, 150), sp('A3', 240, 270), sp('A2hole', 128, 142),
    ]
    const out = groupGlyphs(input, 2)
    expect(out).toHaveLength(6)
    expect(out[0]).toBe('C')
    expect(out[1]).toBe('A1 acc')
    expect(out[3]).toBe('A2 A2hole')
    expect(out[5]).toBe('A3')
  })

  it('keeps tightly kerned letters apart when their ranges barely overlap', () => {
    // real logo: C spans 0-84 and Á starts at 82
    const out = groupGlyphs([sp('C', 0, 84), sp('A', 82, 184), sp('acc', 130, 153)], 0)
    expect(out).toEqual(['C', 'A acc'])
  })

  it('returns an empty list for no subpaths', () => {
    expect(groupGlyphs([], 2)).toEqual([])
  })
})
