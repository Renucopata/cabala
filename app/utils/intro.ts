/** sessionStorage key that marks the intro as seen for this session. */
export const INTRO_KEY = 'cabala:intro'

/**
 * Inline <head> script (see nuxt.config.ts). Decides before first paint whether an
 * intro plays, so returning readers never see it flash: first visit of the session
 * to the album or an article, and never with reduced motion. If the app has not
 * taken over after 7 s (useIntro().start), the page is shown without it.
 */
export const INTRO_SCRIPT = `(function(){try{var h=document.documentElement,k='${INTRO_KEY}',p=location.pathname;
if((p!=='/'&&p.indexOf('/articulos/')!==0)||matchMedia('(prefers-reduced-motion: reduce)').matches||sessionStorage.getItem(k)!==null)return;
sessionStorage.setItem(k,'1');h.classList.add('has-intro');
setTimeout(function(){if(!h.dataset.intro)h.classList.remove('has-intro')},7000)}catch(e){}})()`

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
