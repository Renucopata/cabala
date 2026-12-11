export type ImageRef = {
  url: string
  alt: string
  width?: number
  height?: number
  hotspot?: { x: number; y: number }
}

/** A Portable Text block (`_type: 'block'`) or any custom block type. */
export type PortableTextBlock = { _type: string; _key: string; [k: string]: unknown }

export type FigureBlock = { _type: 'figure'; _key: string; image: ImageRef; caption?: string; fullBleed?: boolean }
export type PullQuoteBlock = { _type: 'pullQuote'; _key: string; text: string; attribution?: string }
export type VideoBlock = { _type: 'video'; _key: string; src: string; poster?: string; caption?: string }

export type BodyBlock = PortableTextBlock | FigureBlock | PullQuoteBlock | VideoBlock

export type HeroLayout = 'flag' | 'split' | 'photo'
export type Accent = 'red' | 'green' | 'white'

/** Which part of the photo a sticker shows: focus point (0 to 1) and zoom (1 = as wide as it fits). */
export type StickerCrop = { x: number; y: number; zoom: number }

export type Article = {
  slug: string
  title: string
  dek: string
  publishedAt: string
  section: { name: string; slug: string }
  issue: { number: number; order: number } | null
  author: { name: string; role?: string } | null
  hero: ImageRef
  layout: { hero: HeroLayout; accent: Accent; headlineLines?: string[] }
  /** Album sticker overrides. Empty means the hero photo and the headline. */
  sticker?: { title?: string; image?: ImageRef; crop?: StickerCrop }
  body: BodyBlock[]
}

export type ArticleSummary = Pick<Article, 'slug' | 'title' | 'dek' | 'section' | 'issue' | 'hero' | 'layout' | 'sticker'>

/** One edition of the magazine, shown as a sticker album: one space per article. */
export type Issue = {
  number: number
  title: string
  date: string
  accent: Accent
  articles: ArticleSummary[]
}
