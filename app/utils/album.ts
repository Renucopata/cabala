import type { ArticleSummary, StickerCrop } from '#shared/types/content'
import { splitHeadline } from './headline'

/** Sticker spaces on one album page. */
export const PER_PAGE = 4

export function paginate<T>(items: T[], size = PER_PAGE): T[][] {
  const pages: T[][] = []
  for (let i = 0; i < items.length; i += size) pages.push(items.slice(i, i + size))
  return pages
}

/**
 * On wide screens pages are seen in pairs. The opening page (issue title) is the
 * left half of spread 0, so page 0 sits beside it and pages 1–2, 3–4… pair up.
 */
export const spreadOf = (page: number) => Math.floor((page + 1) / 2)

/** The page to show after turning once in `dir`. With `spread`, turns a whole pair. */
export function stepPage(page: number, dir: 1 | -1, pages: number, spread: boolean): number {
  const last = Math.max(0, pages - 1)
  if (!spread) return Math.min(last, Math.max(0, page + dir))
  const target = spreadOf(page) + dir
  if (target < 0 || target > spreadOf(last)) return page
  return Math.max(0, target * 2 - 1)
}

export const placedKey = (issue: number | string) => `cabala:album:${issue}`

/** Reads the stored sticker list, ignoring anything broken or no longer in the issue. */
export function parsePlaced(raw: string | null, valid: string[]): string[] {
  if (!raw) return []
  try {
    const list: unknown = JSON.parse(raw)
    return Array.isArray(list) ? [...new Set(list)].filter((s): s is string => valid.includes(s as string)) : []
  } catch {
    return []
  }
}

export const stickerTitle = (a: ArticleSummary) =>
  a.sticker?.title ?? splitHeadline(a.title, a.layout.headlineLines).lines.join(' ')

/** A small, fixed tilt per sticker, as if stuck by hand. */
export const stickerTilt = (number: number) => [-1.4, 1.1, 0.7, -0.8, 1.5][number % 5]!

/** Inline style that shows `crop` of an image inside a clipped box. Shared by the sticker and the zoom into it. */
export function cropStyle({ x, y, zoom }: StickerCrop = { x: 0.5, y: 0, zoom: 1 }) {
  return {
    width: `${zoom * 100}%`,
    height: `${zoom * 100}%`,
    left: `${(1 - zoom) * x * 100}%`,
    top: `${(1 - zoom) * y * 100}%`,
    objectPosition: `${x * 100}% ${y * 100}%`,
  }
}
