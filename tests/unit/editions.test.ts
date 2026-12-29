import { describe, expect, it } from 'vitest'
import type { EditionSummary } from '../../shared/types/edition'
import { groupEditions, monthYear, searchEditions, toOrder, toPage, toView, years } from '../../app/utils/editions'
import { coverCrop, editionNumber, nearestEdition, parseEditorial, pdfNumber, spineColor } from '../../scripts/wp/editions'

const ed = (id: string, title: string, date: string): EditionSummary => ({
  id, number: Number(id) || null, title, date, cover: { url: '', alt: '' }, spine: '#000', ink: '#fff', count: 0,
})
const list = [
  ed('108', 'Leonardo Vaca, velocidad', '2026-10-01'),
  ed('107', 'Dairon Asprilla', '2026-08-31'),
  ed('98', 'Fernando Costa', '2025-09-30'),
  ed('guia-2024', 'Guía Cábala, temporada 2024', '2024-02-16'),
  ed('24', 'Moisés Villarroel', '2018-10-22'),
]
const ids = (f: { edition: EditionSummary }[]) => f.map((x) => x.edition.id)

describe('archive addresses', () => {
  it('falls back to safe values', () => {
    expect([toView('estante'), toView('x'), toView(undefined)]).toEqual(['estante', 'repisa', 'repisa'])
    expect(toOrder(['mes'])).toBe('recientes')
    expect([toPage('3', 10), toPage('99', 10), toPage('0', 10), toPage('abc', 10), toPage(undefined, 0)]).toEqual([3, 10, 1, 1, 1])
  })
})

describe('searchEditions', () => {
  it('ignores accents and case, and needs every word', () => {
    expect(ids(searchEditions(list, 'moises'))).toEqual(['24'])
    expect(ids(searchEditions(list, 'VACA leonardo'))).toEqual(['108'])
    expect(ids(searchEditions(list, 'vaca asprilla'))).toEqual([])
  })
  it('reads a bare number as an edition, not as part of another', () => {
    expect(ids(searchEditions(list, '#108'))).toEqual(['108'])
    expect(ids(searchEditions(list, '10'))).toEqual([])
  })
  it('finds by month and year', () => {
    expect(ids(searchEditions(list, 'octubre'))).toEqual(['108', '24'])
    expect(ids(searchEditions(list, 'octubre 2018'))).toEqual(['24'])
  })
  it('looks inside editions and says what it found', () => {
    expect(searchEditions(list, 'maradona', { 98: ['Maradona, eterno', 'Otra cosa'] })).toEqual([{ edition: list[2], articles: ['Maradona, eterno'] }])
  })
  it('returns everything for an empty search', () => expect(searchEditions(list, '  ')).toHaveLength(5))
})

describe('groupEditions', () => {
  const all = searchEditions(list, '')
  it('groups by year in both directions', () => {
    expect(groupEditions(all, 'recientes').map((g) => g.heading)).toEqual(['2026', '2025', '2024', '2018'])
    expect(groupEditions(all, 'antiguas').map((g) => g.heading)).toEqual(['2018', '2024', '2025', '2026'])
  })
  it('groups by month of the year, January first', () => {
    const g = groupEditions(all, 'mes')
    expect(g.map((x) => x.heading)).toEqual(['Febrero', 'Agosto', 'Septiembre', 'Octubre'])
    expect(ids(g[3]!.items)).toEqual(['108', '24'])
  })
})

it('lists each year once, with its first position', () => {
  expect(years(list)).toEqual([{ year: '2026', index: 0 }, { year: '2025', index: 2 }, { year: '2024', index: 3 }, { year: '2018', index: 4 }])
  expect(monthYear(list[2]!)).toBe('Septiembre 2025')
})

describe('importing editions', () => {
  it('reads edition numbers', () => {
    expect(['#76', '# 46', 'GUÍA 2024', '#1 algo'].map(editionNumber)).toEqual([76, 46, null, null])
  })
  it('reads the number in a PDF name, not a year', () => {
    const f = (n: string) => pdfNumber(`https://x.com/uploads/2025/${n}.pdf`)
    expect(['CABALA-104-web-compressed-1', 'cabala17-web', 'Revista-cabala-69-WEB', 'CABALA2025-_compressed', 'Bases-Premios-CABALA-Temporada-2025'].map(f))
      .toEqual([104, 17, 69, null, null])
  })
  it('puts an article in the nearest edition, or in none', () => {
    const e = [{ date: '2026-08-31T01:00:00' }, { date: '2026-10-01T01:00:00' }]
    expect(nearestEdition('2026-09-30T23:00:00', e)).toBe(e[1])
    expect(nearestEdition('2026-09-15T00:00:00', e)).toBeNull()
  })
  it('splits the editorial', () => {
    expect(parseEditorial('<p><strong>TÍTULO: Diez años</strong></p><p>AUTOR: Fabian – Director</p><p>Hola&nbsp;a todos.</p>'))
      .toEqual({ title: 'Diez años', author: 'Fabian – Director', text: ['Hola a todos.'] })
    expect(parseEditorial('<p>Un título suelto</p><p>Autor: Edsy</p><p>Texto.</p>')).toMatchObject({ title: 'Un título suelto', author: 'Edsy' })
    expect(parseEditorial('<p>Las cábalas son clásicas.</p>')).toEqual({ text: ['Las cábalas son clásicas.'] })
  })
  it('crops the known pictures and leaves the others alone', () => {
    expect(coverCrop(1080, 1440)).toEqual({ left: 90, top: 49, width: 912, height: 1333 })
    expect(coverCrop(1000, 1000)).toBeNull()
  })
  it('prefers a vivid colour over a bigger black area', () => {
    const px = (rgb: number[], n: number) => Array.from({ length: n }, () => rgb).flat()
    expect(spineColor(new Uint8Array([...px([5, 5, 5], 80), ...px([200, 20, 30], 20)]))).toEqual({ spine: '#c8141e', ink: '#fff' })
    expect(spineColor(new Uint8Array(px([250, 250, 250], 9)))).toEqual({ spine: '#fafafa', ink: '#000' })
  })
})
