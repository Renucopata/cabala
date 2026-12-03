import { describe, it, expect } from 'vitest'
import post from '../fixtures/wp-post.json'
import { normalizeWpPost, type WpPost } from '../../scripts/wp/normalize'

const sections = { 7: { name: 'Balón de Oro', slug: 'balon-de-oro' } }

function withContent(extra: string, title = post.title.rendered): WpPost {
  return { ...post, title: { rendered: title }, content: { rendered: extra + post.content.rendered } } as WpPost
}

const textOf = (b: any) => (b.children ?? []).map((c: any) => c.text).join('')

describe('normalizeWpPost', () => {
  it('maps slug, section, hero and issue from a real post', () => {
    const a = normalizeWpPost(post as WpPost, sections, 108, 2)
    expect(a.slug).toBe('leonardo-vaca-velocidad-entrega-y-perseverancia')
    expect(a.section.slug).toBe('balon-de-oro')
    expect(a.hero.url.endsWith('10-BDO.jpg')).toBe(true)
    expect(a.issue).toEqual({ number: 108, order: 2 })
    expect(a.body.length).toBeGreaterThan(5)
  })

  it('decodes HTML entities in the title', () => {
    const a = normalizeWpPost(withContent('', 'XIIdeal &#8211; Messi'), sections, 108, 1)
    expect(a.title).toBe('XIIdeal – Messi')
  })

  it('drops empty paragraphs', () => {
    const a = normalizeWpPost(withContent('<p>&nbsp;</p><p> </p>'), sections, 108, 1)
    expect(a.body.every((b: any) => b._type !== 'block' || textOf(b).trim() !== '')).toBe(true)
  })

  it('extracts the AUTOR line into author and removes it from the body', () => {
    const a = normalizeWpPost(
      withContent('<p><strong>AUTOR: Gustavo Fuss &#8211; Periodista deportivo Red Uno de Bolivia</strong></p>'),
      sections, 108, 1,
    )
    expect(a.author).toEqual({ name: 'Gustavo Fuss', role: 'Periodista deportivo Red Uno de Bolivia' })
    expect(a.body.some((b: any) => textOf(b).includes('AUTOR'))).toBe(false)
  })

  it('turns images into figure blocks with alt falling back to the title', () => {
    const a = normalizeWpPost(
      withContent('<figure class="wp-block-image"><img src="https://x.test/a.jpg" alt="" width="800" height="600"/><figcaption>Pie</figcaption></figure>'),
      sections, 108, 1,
    )
    const fig: any = a.body.find((b) => b._type === 'figure')
    expect(fig.image).toMatchObject({ url: 'https://x.test/a.jpg', alt: a.title, width: 800, height: 600 })
    expect(fig.caption).toBe('Pie')
  })

  it('builds a plain-text dek of at most 160 chars without […]', () => {
    const a = normalizeWpPost(post as WpPost, sections, 108, 1)
    expect(a.dek.length).toBeLessThanOrEqual(160)
    expect(a.dek).not.toMatch(/\[…\]|\[&hellip;\]|<|&#/)
    expect(a.dek.startsWith('Leonardo Vaca conoce el fútbol')).toBe(true)
  })
})
