import type { EditionIndex, EditionSummary } from '#shared/types/edition'

/** Editions on one screen of the shelf: 2 rows of 6, 3 of 4 or 4 of 3. */
export const PER_SHELF = 12

export const VIEWS = ['repisa', 'estante', 'lista'] as const
export type View = (typeof VIEWS)[number]
export const toView = (v: unknown): View => (VIEWS.includes(v as View) ? (v as View) : 'repisa')

export const ORDERS = ['recientes', 'antiguas', 'mes'] as const
export type Order = (typeof ORDERS)[number]
export const toOrder = (v: unknown): Order => (ORDERS.includes(v as Order) ? (v as Order) : 'recientes')

/** A page number from the address, kept within the shelf. */
export function toPage(v: unknown, pages: number): number {
  const n = Number(v)
  return Number.isInteger(n) ? Math.min(Math.max(1, n), Math.max(1, pages)) : 1
}

const MONTHS = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre']
export const yearOf = (e: { date: string }) => e.date.slice(0, 4)
export const monthOf = (e: { date: string }) => MONTHS[Number(e.date.slice(5, 7)) - 1]!
/** "Octubre 2026" */
export const monthYear = (e: { date: string }) => `${monthOf(e)} ${yearOf(e)}`
/** "Oct 2026", for tight spaces. */
export const shortMonth = (e: { date: string }) => `${monthOf(e).slice(0, 3)} ${yearOf(e)}`
export const editionName = (e: Pick<EditionSummary, 'number' | 'title'>) => (e.number ? `Edición ${e.number}` : e.title)

/** Each year with the position of its first edition in the list. */
export function years(list: EditionSummary[]): { year: string; index: number }[] {
  const out: { year: string; index: number }[] = []
  list.forEach((e, index) => {
    if (!out.some((y) => y.year === yearOf(e))) out.push({ year: yearOf(e), index })
  })
  return out
}

/** Lowercase, no accents: "Martín" is found by "martin". */
export const fold = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim()

export type Found = { edition: EditionSummary; /** Articles inside it that match, when its own title does not. */ articles: string[] }

/**
 * Editions whose title, number, month or articles contain every word typed.
 * A bare number means that edition and nothing else.
 */
export function searchEditions(list: EditionSummary[], query: string, index: EditionIndex = {}): Found[] {
  const q = fold(query)
  if (!q) return list.map((edition) => ({ edition, articles: [] }))
  const bare = q.match(/^#?\s*(\d{1,3})$/)
  if (bare) return list.filter((e) => e.number === Number(bare[1])).map((edition) => ({ edition, articles: [] }))
  const words = q.split(/\s+/)
  const has = (text: string) => { const t = fold(text); return words.every((w) => t.includes(w)) }
  return list.flatMap((edition) => {
    if (has(`${edition.title} ${editionName(edition)} ${monthYear(edition)}`)) return [{ edition, articles: [] }]
    const articles = (index[edition.id] ?? []).filter(has)
    return articles.length ? [{ edition, articles }] : []
  })
}

/** Orders the list and splits it under headings: by year, or by month of the year. */
export function groupEditions(found: Found[], order: Order): { heading: string; items: Found[] }[] {
  const byDate = [...found].sort((a, b) => a.edition.date.localeCompare(b.edition.date))
  if (order !== 'antiguas') byDate.reverse()
  const groups = new Map<string, Found[]>()
  if (order === 'mes') for (const m of MONTHS) groups.set(m, [])
  for (const f of byDate) {
    const heading = order === 'mes' ? monthOf(f.edition) : yearOf(f.edition)
    groups.set(heading, [...(groups.get(heading) ?? []), f])
  }
  return [...groups].filter(([, items]) => items.length).map(([heading, items]) => ({ heading, items }))
}
