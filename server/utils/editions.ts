import type { Edition, EditionIndex, EditionPage, EditionSummary } from '#shared/types/edition'

/** The archive, newest first. Produced by `pnpm import:editions`. */
const archive = async () => (await useStorage('assets:editions').getItem<Edition[]>('index.json')) ?? []

const summary = ({ id, number, title, date, cover, spine, ink, count }: Edition): EditionSummary =>
  ({ id, number, title, date, cover, spine, ink, count })

export const listEditions = async (): Promise<EditionSummary[]> => (await archive()).map(summary)

export const indexEditions = async (): Promise<EditionIndex> =>
  Object.fromEntries((await archive()).map((e) => [e.id, e.contents.map((c) => c.title)]))

export async function getEdition(id: string): Promise<EditionPage | null> {
  const all = await archive()
  const i = all.findIndex((e) => e.id === id)
  if (i === -1) return null
  const latest = await getIssue('latest')
  // Articles already on this site open here; the rest still open on the old one.
  const here = new Set((await listArticles(all[i]!.number ?? undefined)).map((a) => a.slug))
  const contents = all[i]!.contents.map((c) => {
    const slug = c.url.split('/').filter(Boolean).at(-1) ?? ''
    return here.has(slug) ? { ...c, url: `/articulos/${slug}` } : c
  })
  return {
    ...all[i]!,
    contents,
    album: latest?.number === all[i]!.number,
    newer: all[i - 1] ? summary(all[i - 1]!) : null,
    older: all[i + 1] ? summary(all[i + 1]!) : null,
  }
}
