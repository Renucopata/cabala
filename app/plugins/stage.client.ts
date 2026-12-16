import { getGPUTier } from 'detect-gpu'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'
import { isInAppBrowser, pickQuality } from '~/utils/quality'

gsap.registerPlugin(ScrollTrigger)

/**
 * Decides the quality level after the page is usable, then (unless "off")
 * starts smooth scrolling and lazy-loads the Three.js stage.
 */
export default defineNuxtPlugin(() => {
  const { stage, quality } = useStage()

  onNuxtReady(async () => {
    // The editors' panel is a plain form: no flags, no smooth scroll. It leaves to the site by full page loads.
    if (location.pathname.startsWith('/panel')) return

    // The GPU check and Three.js are heavy: during the first-visit intro they would make it skip.
    const intro = useIntro()
    if (intro.active()) {
      await intro.done
      await useEntrance().done()
    }

    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches
    const saveData = Boolean((navigator as any).connection?.saveData)
    let gpuTier: number | null = null
    if (!reducedMotion && !saveData) {
      try {
        gpuTier = (await getGPUTier({ benchmarksURL: '/detect-gpu' })).tier
      } catch {
        gpuTier = null
      }
    }
    quality.value = pickQuality({ gpuTier, reducedMotion, saveData, inApp: isInAppBrowser(navigator.userAgent) })
    document.documentElement.dataset.quality = quality.value
    if (quality.value === 'off') return

    // Smooth scroll for wheel / trackpad; touch keeps native scrolling.
    const lenis = new Lenis({ autoRaf: false, syncTouch: false })
    lenis.on('scroll', ScrollTrigger.update)
    gsap.ticker.lagSmoothing(0)

    let Stage: typeof import('~/webgl/Stage').Stage
    try {
      ;({ Stage } = await import('~/webgl/Stage'))
    } catch {
      gsap.ticker.add((t) => lenis.raf(t * 1000))
      return
    }

    const canvas = document.createElement('canvas')
    canvas.className = 'gl-stage'
    canvas.setAttribute('aria-hidden', 'true')
    document.body.prepend(canvas)

    const created = Stage.create(canvas, quality.value)
    if (!created) {
      canvas.remove()
      quality.value = 'off'
      document.documentElement.dataset.quality = 'off'
      gsap.ticker.add((t) => lenis.raf(t * 1000))
      return
    }

    const showImagesAgain = () => {
      document.querySelectorAll<HTMLImageElement>('img[data-gl]').forEach((img) => delete img.dataset.gl)
      document.documentElement.classList.remove('gl-on')
    }
    created.onLost = () => {
      showImagesAgain()
      created.destroy()
      canvas.remove()
      stage.value = null
      quality.value = 'off'
    }

    document.documentElement.classList.add('gl-on')
    stage.value = created
    window.addEventListener('resize', () => created.resize())
    window.addEventListener('pointermove', (e) => created.poke(e.clientX, e.clientY, 0.35), { passive: true })
    window.addEventListener('pointerdown', (e) => created.poke(e.clientX, e.clientY, 1), { passive: true })

    let lastY = window.scrollY
    let vel = 0
    gsap.ticker.add((t) => {
      lenis.raf(t * 1000)
      const y = window.scrollY
      vel += (y - lastY - vel) * 0.2 // smoothed px per frame
      lastY = y
      created.setScrollVelocity(vel)
      created.render(t)
    })
  })
})
