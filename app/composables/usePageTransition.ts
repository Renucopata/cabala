import gsap from 'gsap'

/**
 * "Next flag" transition: the card's image grows to fill the screen while the
 * rest of the page fades, then the route changes underneath. With reduced
 * motion or effects off it is a plain navigation. The animation never waits
 * on data: the new page renders as soon as its content arrives.
 */
export function usePageTransition() {
  const { quality } = useStage()
  let busy = false

  async function goTo(path: string, media: HTMLElement | null, fadeRoot: HTMLElement | null) {
    if (busy) return
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
    if (!media || reduced || quality.value === 'off') return navigateTo(path)

    busy = true
    // Start fetching the next page while the animation runs.
    const nav = new Promise<void>((resolve) => setTimeout(resolve, 650)).then(() => navigateTo(path))

    const r = media.getBoundingClientRect()
    Object.assign(media.style, {
      position: 'fixed', top: `${r.top}px`, left: `${r.left}px`,
      width: `${r.width}px`, height: `${r.height}px`, zIndex: '50', margin: '0',
    })
    if (fadeRoot) {
      gsap.to(fadeRoot.querySelectorAll('[data-fade-on-leave]'), { opacity: 0, duration: 0.35, ease: 'power1.out' })
    }
    await gsap.to(media, {
      top: 0, left: 0, width: window.innerWidth, height: window.innerHeight,
      duration: 0.9, ease: 'power3.inOut',
    })
    window.scrollTo(0, 0)
    await nav
    busy = false
  }

  return { goTo }
}
