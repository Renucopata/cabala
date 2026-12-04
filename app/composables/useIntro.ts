let resolveDone: () => void = () => {}
const done = new Promise<void>((resolve) => { resolveDone = resolve })
let finished = false

/**
 * Shared state of the first-visit intro. The inline head script adds
 * `html.has-intro` before first paint when the intro should play; the intro is
 * active from then until `finish()`.
 */
export function useIntro() {
  const active = () =>
    import.meta.client && !finished && document.documentElement.classList.contains('has-intro')

  function finish() {
    if (finished) return
    finished = true
    if (import.meta.client) document.documentElement.classList.remove('has-intro')
    resolveDone()
  }

  return { active, done, finish }
}
