import { describe, it, expect } from 'vitest'
import { nextArticle } from '../../app/utils/next-article'
import type { ArticleSummary } from '../../shared/types/content'

const make = (n: number): ArticleSummary => ({
  slug: `a${n}`,
  title: `A${n}`,
  dek: '',
  section: { name: 'S', slug: 's' },
  issue: { number: 108, order: n },
  hero: { url: '', alt: '' },
  layout: { hero: 'flag', accent: 'red' },
})
const list = [1, 2, 3, 4].map(make)

describe('nextArticle', () => {
  it('returns the following article in issue order', () => {
    expect(nextArticle(list, 'a2')?.slug).toBe('a3')
  })
  it('wraps from the last article to the first', () => {
    expect(nextArticle(list, 'a4')?.slug).toBe('a1')
  })
  it('returns null when the article is alone', () => {
    expect(nextArticle([make(1)], 'a1')).toBeNull()
  })
  it('returns the first article for an unknown slug', () => {
    expect(nextArticle(list, 'zzz')?.slug).toBe('a1')
  })
  it('returns null for an empty list', () => {
    expect(nextArticle([], 'a1')).toBeNull()
  })
  it('never returns the current article', () => {
    for (const a of list) expect(nextArticle(list, a.slug)?.slug).not.toBe(a.slug)
  })
})
