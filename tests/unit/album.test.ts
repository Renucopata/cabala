import { describe, it, expect } from 'vitest'
import { paginate, parsePlaced, placedKey, spreadOf, stepPage, stickerTitle } from '../../app/utils/album'
import type { ArticleSummary } from '../../shared/types/content'

const range = (n: number) => Array.from({ length: n }, (_, i) => i)

describe('paginate', () => {
  it.each([[0, 0], [1, 1], [4, 1], [5, 2], [18, 5]])('puts %i articles on %i pages', (items, pages) => {
    const out = paginate(range(items))
    expect(out).toHaveLength(pages)
    expect(out.flat()).toEqual(range(items))
  })
})

describe('spreadOf', () => {
  it('shares the first spread with the opening page, then pairs pages', () => {
    expect([0, 1, 2, 3, 4].map(spreadOf)).toEqual([0, 1, 1, 2, 2])
  })
})

describe('stepPage', () => {
  it('moves one page at a time on phones and stops at both ends', () => {
    expect(stepPage(0, 1, 5, false)).toBe(1)
    expect(stepPage(0, -1, 5, false)).toBe(0)
    expect(stepPage(4, 1, 5, false)).toBe(4)
  })
  it('moves one spread at a time on wide screens', () => {
    expect(stepPage(0, 1, 5, true)).toBe(1)
    expect(stepPage(1, 1, 5, true)).toBe(3)
    expect(stepPage(2, 1, 5, true)).toBe(3)
    expect(stepPage(4, 1, 5, true)).toBe(4)
    expect(stepPage(3, -1, 5, true)).toBe(1)
    expect(stepPage(2, -1, 5, true)).toBe(0)
    expect(stepPage(0, -1, 5, true)).toBe(0)
  })
  it('stays on the only page', () => {
    expect(stepPage(0, 1, 1, true)).toBe(0)
    expect(stepPage(0, 1, 0, false)).toBe(0)
  })
})

describe('parsePlaced', () => {
  const valid = ['a', 'b', 'c']
  it.each([[null], ['{bad'], ['{"a":1}'], ['3'], ['null']])('starts empty for %s', (raw) => {
    expect(parsePlaced(raw, valid)).toEqual([])
  })
  it('drops slugs that left the issue, duplicates and non-strings', () => {
    expect(parsePlaced('["b","gone","b",4,"a"]', valid)).toEqual(['b', 'a'])
  })
  it('uses one key per issue', () => {
    expect(placedKey(108)).toBe('cabala:album:108')
  })
})

describe('stickerTitle', () => {
  const base: ArticleSummary = {
    slug: 'x', title: 'Leonardo Vaca, velocidad, entrega', dek: '', section: { name: 'S', slug: 's' },
    issue: { number: 108, order: 1 }, hero: { url: '', alt: '' }, layout: { hero: 'flag', accent: 'red' },
  }
  it('takes the headline without its subtitle', () => {
    expect(stickerTitle(base)).toBe('Leonardo Vaca')
  })
  it('prefers the title chosen by the editor', () => {
    expect(stickerTitle({ ...base, sticker: { title: 'El Leo' } })).toBe('El Leo')
  })
})
