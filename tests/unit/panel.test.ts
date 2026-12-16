import { describe, expect, it } from 'vitest'
import { adPositions, readingMinutes, toEditBlocks } from '~/utils/panel'

const para = (k: string, text = 'uno dos tres') => ({ _type: 'block', _key: k, style: 'normal', children: [{ text }] })

describe('panel blocks', () => {
  it('turns every kind of body block into something editable', () => {
    const body = [para('a', 'Hola'), { _type: 'block', _key: 'b', style: 'h2', children: [{ text: 'Sub' }, { text: 'título' }] }, { _type: 'figure', _key: 'c', image: { url: '/x.jpg', alt: '' }, caption: 'Pie' }, { _type: 'pullQuote', _key: 'd', text: 'Cita', attribution: 'Él' }]
    expect(toEditBlocks(body as any).map((b) => [b.kind, b.text, b.caption ?? '', b.image ?? ''])).toEqual([
      ['p', 'Hola', '', ''], ['h2', 'Subtítulo', '', ''], ['figure', '', 'Pie', '/x.jpg'], ['quote', 'Cita', 'Él', ''],
    ])
  })
  it('shows the editor the same ad positions the article will use', () => {
    const blocks = toEditBlocks(Array.from({ length: 20 }, (_, i) => para(String(i))) as any)
    const cuts = adPositions(blocks, 2)
    expect(cuts).toHaveLength(2)
    expect(cuts[0]).toBeGreaterThanOrEqual(3)
    expect(adPositions(blocks.slice(0, 4), 2)).toEqual([])
  })
  it('estimates reading time', () => {
    expect(readingMinutes(toEditBlocks([para('a', 'palabra '.repeat(600))] as any))).toBe(3)
    expect(readingMinutes([])).toBe(1)
  })
})

describe('ad checks', async () => {
  const { adProblems, templateDefaults } = await import('~/utils/panel-ads')
  const ad = (extra = {}) => ({ id: 'x', sponsor: { name: 'BNB' }, title: 'El penal', board: 'Patea', placements: ['album-board'], cta: { label: 'Ir', url: 'https://www.bnb.com.bo' }, ...extra }) as any
  it('accepts a complete ad', () => expect(adProblems(ad())).toEqual([]))
  it('names what is missing or wrong', () => {
    expect(adProblems(ad({ title: '', placements: [], cta: { label: 'Ir', url: 'www.bnb' } }))).toHaveLength(3)
    expect(adProblems(ad({ cta: { label: 'Ir', url: 'https://bnb' } }))).toHaveLength(1)
    expect(adProblems(ad({ board: 'x'.repeat(61) }))[0]).toMatch(/60/)
  })
  it('lets an ad without a link through (it explains it is an example)', () => expect(adProblems(ad({ cta: { label: 'Ir' } }))).toEqual([]))
  it('fills in each template', () => {
    for (const t of ['penalty', 'scratch', 'colors'] as const) expect(Object.keys(templateDefaults(t))).toEqual([t])
  })
})
