import type { ArticleSummary } from '#shared/types/content'

/** The article after `currentSlug` in the list's order, wrapping around. Never the current one. */
export function nextArticle(list: ArticleSummary[], currentSlug: string): ArticleSummary | null {
  const i = list.findIndex((a) => a.slug === currentSlug)
  if (i === -1) return list[0] ?? null
  if (list.length < 2) return null
  return list[(i + 1) % list.length]!
}
