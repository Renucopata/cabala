import { describe, it, expect } from 'vitest'
import { INTRO_KEY, INTRO_SCRIPT, groupGlyphs } from '../../app/utils/intro'

/** Runs the inline head script against a fake page and returns what it did. */
function visit(path: string, { seen = null as string | null, reduced = false, blocked = false } = {}) {
  const classes = new Set<string>()
  const html = { classList: { add: (c: string) => classes.add(c), remove: (c: string) => classes.delete(c) }, dataset: {} as Record<string, string> }
  const store = new Map<string, string>(seen === null ? [] : [[INTRO_KEY, seen]])
  let failsafe: { fn: () => void; ms: number } | null = null
  const session = {
    getItem: (k: string) => { if (blocked) throw new Error('blocked'); return store.get(k) ?? null },
    setItem: (k: string, v: string) => { if (blocked) throw new Error('blocked'); store.set(k, v) },
  }
  new Function('document', 'location', 'matchMedia', 'sessionStorage', 'setTimeout', INTRO_SCRIPT)(
    { documentElement: html }, { pathname: path }, () => ({ matches: reduced }), session,
    (fn: () => void, ms: number) => { failsafe = { fn, ms } },
  )
  return { playing: () => classes.has('has-intro'), html, stored: store.get(INTRO_KEY), failsafe: failsafe as { fn: () => void; ms: number } | null }
}

describe('INTRO_SCRIPT', () => {
  it.each(['/', '/articulos/leonardo-vaca'])('plays on the first visit to %s and remembers it', (path) => {
    const v = visit(path)
    expect(v.playing()).toBe(true)
    expect(v.stored).toBe('1')
  })
  it('stays away from other pages, without using up the visit', () => {
    const v = visit('/otra')
    expect(v.playing()).toBe(false)
    expect(v.stored).toBeUndefined()
  })
  it('does not play twice in a session, with reduced motion or with storage blocked', () => {
    expect(visit('/', { seen: '1' }).playing()).toBe(false)
    expect(visit('/', { reduced: true }).playing()).toBe(false)
    expect(visit('/', { blocked: true }).playing()).toBe(false)
  })
  it('gets out of the way when the app never starts', () => {
    const v = visit('/')
    expect(v.failsafe?.ms).toBe(7000)
    v.failsafe!.fn()
    expect(v.playing()).toBe(false)
  })
  it('is left alone once the app has taken over', () => {
    const v = visit('/')
    v.html.dataset.intro = 'on'
    v.failsafe!.fn()
    expect(v.playing()).toBe(true)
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
