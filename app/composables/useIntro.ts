import gsap from 'gsap'

let resolveDone: () => void = () => {}
const done = new Promise<void>((resolve) => { resolveDone = resolve })
let finished = false

const SCROLL_KEYS = [' ', 'PageDown', 'PageUp', 'ArrowDown', 'ArrowUp', 'Home', 'End']
const blockWheel = (e: Event) => { e.preventDefault(); e.stopImmediatePropagation() }
const blockKeys = (e: KeyboardEvent) => { if (SCROLL_KEYS.includes(e.key)) e.preventDefault() }

/**
 * Shared state of the first-visit intro. The inline head script adds
 * `html.has-intro` before first paint when the intro should play; the intro is
 * active from then until `finish()`. `start()` tells the script's failsafe that
 * the app is running the intro, and holds the page still meanwhile.
 */
export function useIntro() {
  const active = () =>
    import.meta.client && !finished && document.documentElement.classList.contains('has-intro')

  function start() {
    document.documentElement.dataset.intro = 'on'
    window.scrollTo(0, 0)
    // One slow frame while the page starts must pause the intro, not skip part of it.
    gsap.ticker.lagSmoothing(150, 33)
    window.addEventListener('wheel', blockWheel, { passive: false, capture: true })
    window.addEventListener('keydown', blockKeys)
  }

  function finish() {
    if (finished || import.meta.server) return
    finished = true
    // Back to GSAP's default; the stage plugin, which waits for the intro, sets its own.
    if (document.documentElement.dataset.intro) gsap.ticker.lagSmoothing(500, 33)
    window.removeEventListener('wheel', blockWheel, { capture: true })
    window.removeEventListener('keydown', blockKeys)
    document.documentElement.classList.remove('has-intro')
    resolveDone()
  }

  return { active, done, start, finish }
}
