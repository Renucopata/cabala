/** sessionStorage key that marks the intro as seen for this session. */
export const INTRO_KEY = 'cabala:intro'

/** Play the intro only on the first visit of the session, and never with reduced motion. */
export function shouldPlayIntro(seen: string | null, reducedMotion: boolean): boolean {
  return !reducedMotion && seen === null
}

export interface Subpath { d: string; minX: number; maxX: number }

/**
 * Group traced subpaths into one path per letter, left to right. A subpath joins
 * the previous letter when at least half of the narrower of the two lies inside
 * the other (`gap` px of slack): a letter's counters (holes) and its accent.
 * Tightly kerned neighbours whose ranges only touch stay apart.
 */
export function groupGlyphs(subpaths: Subpath[], gap: number): string[] {
  const sorted = [...subpaths].sort((a, b) => a.minX - b.minX)
  const groups: { parts: string[]; minX: number; maxX: number }[] = []
  for (const s of sorted) {
    const last = groups[groups.length - 1]
    const overlap = last ? Math.min(last.maxX, s.maxX) - Math.max(last.minX, s.minX) + gap : -Infinity
    if (last && overlap >= 0.5 * Math.min(last.maxX - last.minX, s.maxX - s.minX)) {
      last.parts.push(s.d)
      last.maxX = Math.max(last.maxX, s.maxX)
    } else {
      groups.push({ parts: [s.d], minX: s.minX, maxX: s.maxX })
    }
  }
  return groups.map((g) => g.parts.join(' '))
}
