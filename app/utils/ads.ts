import type { Ad, AdPlacement } from '#shared/types/ads'

/**
 * The ads booked for a place, best first: those aimed at this article, then the
 * rest. `turn` (the article's order) rotates the rest, so sponsors share the lead.
 */
export function adsFor(ads: Ad[], placement: AdPlacement, { slug, turn = 0 }: { slug?: string; turn?: number } = {}): Ad[] {
  const here = ads.filter((a) => a.placements.includes(placement))
  const aimed = here.filter((a) => slug && a.articles?.includes(slug))
  const open = here.filter((a) => !a.articles?.length)
  const k = open.length ? turn % open.length : 0
  return [...aimed, ...open.slice(k), ...open.slice(0, k)]
}

type Block = { _type: string; style?: unknown; listItem?: unknown }
const isParagraph = (b?: Block) => b?._type === 'block' && b.style === 'normal' && !b.listItem

const MAX_INLINE = 2
const BEFORE_FIRST = 3 // paragraphs
const FIRST_IDEAL = 5 // blocks
const BETWEEN = 5 // blocks
const AFTER_LAST = 2 // blocks

/**
 * Splits an article's body where its ads go: one ad between each two segments.
 * Only between two plain paragraphs, never before the third is over, and fewer
 * ads than asked for when the text is too short for them.
 */
export function adSegments<T extends Block>(body: T[], count: number): T[][] {
  let paragraphs = 0
  const spots: number[] = []
  body.forEach((b, i) => {
    if (paragraphs >= BEFORE_FIRST && isParagraph(body[i - 1]) && isParagraph(b) && body.length - i >= AFTER_LAST) spots.push(i)
    if (isParagraph(b)) paragraphs++
  })

  const wanted = Math.min(count, MAX_INLINE)
  const cuts: number[] = []
  // The first comes early even in a long article, the second well into it.
  const ideals = [Math.min(FIRST_IDEAL, body.length * 0.4), body.length * 0.6].slice(0, wanted)
  for (const ideal of ideals) {
    const last = cuts.at(-1)
    const free = spots.filter((i) => last === undefined || i - last >= BETWEEN)
    if (!free.length) break
    cuts.push(free.reduce((best, i) => (Math.abs(i - ideal) < Math.abs(best - ideal) ? i : best)))
  }
  return [0, ...cuts].map((from, i) => body.slice(from, cuts[i]))
}
