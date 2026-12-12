import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import type { Ad } from '#shared/types/ads'
import { adSegments, adsFor } from '~/utils/ads'
import { aimFromFlick, resolveShot, GOAL } from '~/utils/penalty'
import { scratchedRatio } from '~/utils/scratch'
import { recordAdEvent, AD_LOG_MAX } from '~/utils/track-ad'

const ad = (id: string, extra: Partial<Ad> = {}) => ({ id, placements: ['article-inline'], ...extra }) as Ad
const p = (n: number) => ({ _type: 'block', _key: `p${n}`, style: 'normal' })
const ps = (n: number) => Array.from({ length: n }, (_, i) => p(i))

describe('adsFor', () => {
  it('keeps only the ads booked for the place, in order', () => {
    const list = [ad('a'), ad('b', { placements: ['album-board'] }), ad('c')]
    expect(adsFor(list, 'article-inline').map((a) => a.id)).toEqual(['a', 'c'])
  })
  it('puts ads aimed at this article first and drops those aimed at others', () => {
    const list = [ad('any'), ad('mine', { articles: ['x'] }), ad('other', { articles: ['y'] })]
    expect(adsFor(list, 'article-inline', { slug: 'x' }).map((a) => a.id)).toEqual(['mine', 'any'])
  })
  it('takes turns, so consecutive articles open with different sponsors', () => {
    const list = [ad('a'), ad('b'), ad('c')]
    expect(adsFor(list, 'article-inline', { turn: 1 }).map((a) => a.id)).toEqual(['b', 'c', 'a'])
    expect(adsFor(list, 'article-inline', { turn: 3 }).map((a) => a.id)).toEqual(['a', 'b', 'c'])
  })
  it('copes with no ads', () => expect(adsFor([], 'album-board', { turn: 4 })).toEqual([]))
})

describe('adSegments', () => {
  const join = (s: { _key: string }[][]) => s.flat().map((b) => b._key)
  it('loses nothing and keeps the order', () => {
    const body = ps(20)
    expect(join(adSegments(body, 2))).toEqual(body.map((b) => b._key))
  })
  it('never places an ad before the third paragraph is over, and at most two', () => {
    for (let n = 0; n < 60; n++) {
      const s = adSegments(ps(n), 5)
      expect(s.length).toBeLessThanOrEqual(3)
      if (s.length > 1) expect(s[0]!.length).toBeGreaterThanOrEqual(3)
    }
  })
  it('leaves very short articles alone and always ends on text', () => {
    expect(adSegments(ps(4), 2)).toHaveLength(1)
    for (let n = 5; n < 60; n++) expect(adSegments(ps(n), 2).at(-1)!.length).toBeGreaterThanOrEqual(2)
  })
  it('shows the first ad early, however long the article is', () => {
    expect(adSegments(ps(60), 2)[0]!.length).toBeLessThanOrEqual(6)
  })
  it('keeps two ads well apart', () => {
    const s = adSegments(ps(30), 2)
    expect(s).toHaveLength(3)
    expect(s[1]!.length).toBeGreaterThanOrEqual(5)
  })
  it('only sits between two plain paragraphs', () => {
    const quote = { _type: 'pullQuote', _key: 'q' }, h = { _type: 'block', _key: 'h', style: 'h2' }, li = (k: string) => ({ ...p(0), _key: k, listItem: 'bullet' })
    const body = [p(0), p(1), p(2), quote, p(3), h, p(4), li('l1'), li('l2'), p(5), p(6), p(7), p(8)]
    const s = adSegments(body, 1)
    expect(s).toHaveLength(2)
    for (const b of [s[0]!.at(-1)!, s[1]![0]!]) expect(b).toMatchObject({ _type: 'block', style: 'normal' })
    expect(s[0]!.at(-1)).not.toHaveProperty('listItem')
  })
  it('does nothing without ads', () => expect(adSegments(ps(20), 0)).toHaveLength(1))
})

describe('the booked ads', () => {
  const read = (dir: string) => readdirSync(`content/${dir}`).map((f) => JSON.parse(readFileSync(`content/${dir}/${f}`, 'utf8')))
  const ads = read('ads'), sponsors = read('sponsors').map((s) => s.slug)
  it('belong to a known sponsor and carry what their template needs', () => {
    for (const a of ads) {
      expect(sponsors).toContain(a.sponsor)
      expect(a[a.template]).toBeTypeOf('object')
      if (a.cta.url) expect(a.cta.url).toMatch(/^https:\/\//)
    }
  })
  it('are booked by the issue under their real ids', () => {
    for (const i of read('issues')) for (const id of i.ads ?? []) expect(ads.map((a) => a.id)).toContain(id)
  })
})

describe('penalty', () => {
  const ball = { x: 200, y: 430 }
  it('sends an upward flick towards where it points', () => {
    const left = aimFromFlick(ball, { x: -60, y: -150 }, 200), right = aimFromFlick(ball, { x: 60, y: -150 }, 200)
    expect(left!.x).toBeLessThan(200)
    expect(right!.x).toBeGreaterThan(200)
  })
  it('a faster flick goes higher', () => {
    expect(aimFromFlick(ball, { x: 0, y: -160 }, 90)!.y).toBeLessThan(aimFromFlick(ball, { x: 0, y: -160 }, 500)!.y)
  })
  it('ignores taps and downward pulls', () => {
    expect(aimFromFlick(ball, { x: 2, y: -6 }, 60)).toBeNull()
    expect(aimFromFlick(ball, { x: 10, y: 90 }, 200)).toBeNull()
  })
  it('is wide outside the posts, saved in the keeper\'s reach, and a goal elsewhere', () => {
    const mid = (GOAL.top + GOAL.bottom) / 2
    expect(resolveShot({ x: GOAL.left - 20, y: mid }, 200)).toBe('miss')
    expect(resolveShot({ x: 200, y: GOAL.top - 15 }, 200)).toBe('miss')
    expect(resolveShot({ x: 205, y: mid }, 200)).toBe('save')
    expect(resolveShot({ x: GOAL.right - 20, y: mid }, GOAL.left + 60)).toBe('goal')
  })
})

describe('scratchedRatio', () => {
  it('is the share of see-through pixels', () => {
    const px = (a: number) => [0, 0, 0, a]
    expect(scratchedRatio(new Uint8ClampedArray([...px(0), ...px(255), ...px(10), ...px(200)]))).toBe(0.5)
    expect(scratchedRatio(new Uint8ClampedArray())).toBe(0)
  })
})

describe('recordAdEvent', () => {
  const store = (initial?: string) => { let v = initial ?? null; return { getItem: () => v, setItem: (_: string, s: string) => { v = s }, read: () => JSON.parse(v!) } }
  it('appends, survives broken data and stays small', () => {
    const s = store('{broken')
    for (let i = 0; i < AD_LOG_MAX + 5; i++) recordAdEvent(s, { ad: 'a', placement: 'album-board', event: 'click', at: i })
    expect(s.read()).toHaveLength(AD_LOG_MAX)
    expect(s.read().at(-1).at).toBe(AD_LOG_MAX + 4)
  })
  it('never throws when storage is blocked', () => {
    const blocked = { getItem: () => { throw new Error('no') }, setItem: () => { throw new Error('no') } }
    expect(() => recordAdEvent(blocked, { ad: 'a', placement: 'album-board', event: 'click', at: 0 })).not.toThrow()
  })
})
