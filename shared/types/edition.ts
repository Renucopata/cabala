import type { ImageRef } from './content'

/** One edition of the magazine in the archive, as the shelf, the bookcase and the list show it. */
export type EditionSummary = {
  /** The number, or a slug for the special ones ("guia-2024"). It is the page's address. */
  id: string
  /** Empty for special editions, which are not part of the count. */
  number: number | null
  /** The cover story. */
  title: string
  /** YYYY-MM-DD */
  date: string
  cover: ImageRef
  /** The spine's colour, taken from the cover, and the ink that reads on it. */
  spine: string
  ink: '#fff' | '#000'
  /** How many articles it has. */
  count: number
}

export type EditionArticle = {
  title: string
  section: string
  /** On the old site until the article is migrated. */
  url: string
}

export type Edition = EditionSummary & {
  /** The editorial that opens the edition. */
  editorial: { title?: string; author?: string; text: string[] }
  pdf?: string
  contents: EditionArticle[]
}

/** Article titles by edition, to search inside them. */
export type EditionIndex = Record<string, string[]>

/** What an edition's page needs. */
export type EditionPage = Edition & {
  /** It has its own sticker album on this site (for now, only the latest). */
  album: boolean
  older: EditionSummary | null
  newer: EditionSummary | null
}
