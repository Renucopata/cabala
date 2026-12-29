import * as he from 'he'

/** Pure helpers for scripts/wp/import-editions.ts, kept apart so they can be tested. */

export const plain = (html: string) =>
  he.decode(html.replace(/<[^>]*>/g, ' ')).replace(/[\u00a0\s]+/g, ' ').trim()

/** "#76", "# 46" → 76, 46. Anything else is a special edition or a post titled after its editorial. */
export const editionNumber = (title: string): number | null => {
  const m = plain(title).match(/^#\s*(\d+)$/)
  return m ? Number(m[1]) : null
}

const day = (iso: string) => Date.parse(`${iso.slice(0, 10)}T00:00:00Z`) / 864e5

/**
 * WordPress never stored which edition an article belongs to, but an edition and
 * its articles were always published together. An article joins the nearest
 * edition within `max` days; the rest were loose news.
 */
export function nearestEdition<T extends { date: string }>(date: string, editions: T[], max = 2): T | null {
  let best: T | null = null
  let gap = Infinity
  for (const e of editions) {
    const d = Math.abs(day(e.date) - day(date))
    if (d < gap) { best = e; gap = d }
  }
  return gap <= max ? best : null
}

/** The edition number in a PDF's file name: CABALA-104-web.pdf, cabala17-web.pdf, Revista-cabala-69-WEB.pdf. */
export function pdfNumber(url: string): number | null {
  const m = url.split('/').pop()!.match(/^(?:revista-)?cabala-?(\d{1,3})(?!\d)/i)
  return m ? Number(m[1]) : null
}

const TITLE_RE = /^T[IÍ]TULO\s*[:.]\s*/i
const AUTHOR_RE = /^(?:AUTORA?|AUTORES)\s*[:.]\s*/i

/** Splits an edition's text into the editorial's title, author and paragraphs. */
export function parseEditorial(html: string): { title?: string; author?: string; text: string[] } {
  const lines = html
    .split(/<\/(?:p|h[1-6]|li|div|blockquote)>|<br\s*\/?>/i)
    .map(plain)
    .filter(Boolean)
  let title: string | undefined
  let author: string | undefined
  const text: string[] = []
  for (const line of lines) {
    if (!text.length || !author) {
      if (AUTHOR_RE.test(line) && line.length < 160) { author ??= line.replace(AUTHOR_RE, ''); continue }
      if (TITLE_RE.test(line)) { title ??= line.replace(TITLE_RE, ''); continue }
    }
    // An unlabelled title: a short first line that does not end like a sentence.
    if (!title && !text.length && line.length <= 90 && !/[.:;,]$/.test(line)) { title = line; continue }
    text.push(line)
  }
  return { ...(title ? { title } : {}), ...(author ? { author } : {}), text }
}

/**
 * The site's covers are pictures of the magazine lying on a plain background.
 * They come from three templates, told apart by the picture's shape; this is
 * where the magazine itself is, as fractions of the picture.
 */
const TEMPLATES = [
  { shape: 0.732, left: 0.0825, right: 0.935, top: 0.0445, bottom: 0.956 },
  { shape: 0.75, left: 0.0835, right: 0.928, top: 0.034, bottom: 0.96 },
  { shape: 0.8, left: 0.1025, right: 0.8975, top: 0.033, bottom: 0.965 },
]

export function coverCrop(width: number, height: number) {
  const shape = width / height
  const t = TEMPLATES.reduce((a, b) => (Math.abs(b.shape - shape) < Math.abs(a.shape - shape) ? b : a))
  if (Math.abs(t.shape - shape) > 0.015) return null
  const left = Math.round(t.left * width)
  const top = Math.round(t.top * height)
  return { left, top, width: Math.round(t.right * width) - left, height: Math.round(t.bottom * height) - top }
}

const hex = (n: number) => Math.round(n).toString(16).padStart(2, '0')
const luminance = (rgb: number[]) => {
  const [r, g, b] = rgb.map((v) => (v / 255 <= 0.03928 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!
}

/**
 * The cover's most characteristic colour, from raw RGB pixels: they are grouped
 * into coarse buckets and scored by how many there are and how vivid they look.
 */
export function spineColor(pixels: Uint8Array): { spine: string; ink: '#fff' | '#000' } {
  const buckets = new Map<number, { n: number; rgb: number[] }>()
  for (let i = 0; i + 2 < pixels.length; i += 3) {
    const [r, g, b] = [pixels[i]!, pixels[i + 1]!, pixels[i + 2]!]
    const key = ((r >> 5) << 6) | ((g >> 5) << 3) | (b >> 5)
    const it = buckets.get(key) ?? { n: 0, rgb: [0, 0, 0] }
    it.n++; it.rgb[0]! += r; it.rgb[1]! += g; it.rgb[2]! += b
    buckets.set(key, it)
  }
  let best = [32, 32, 32]
  let score = -1
  for (const { n, rgb } of buckets.values()) {
    const c = rgb.map((v) => v / n)
    const max = Math.max(...c), min = Math.min(...c)
    const vivid = max ? (max - min) / max : 0
    const s = n * (0.02 + vivid ** 1.5 * Math.min(1, max / 120) ** 2)
    if (s > score) { score = s; best = c }
  }
  const l = luminance(best)
  return { spine: `#${best.map(hex).join('')}`, ink: 1.05 / (l + 0.05) >= 4.5 || 1.05 / (l + 0.05) >= (l + 0.05) / 0.05 ? '#fff' : '#000' }
}
