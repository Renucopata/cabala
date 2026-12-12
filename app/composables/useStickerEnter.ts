import gsap from 'gsap'
import type { ArticleSummary } from '#shared/types/content'
import { cropStyle } from '~/utils/album'

const WIDTHS = [640, 960, 1280, 1600, 2048]
const HERO_TIMEOUT = 4000
const frame = () => new Promise((r) => requestAnimationFrame(r))
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))

export interface EnterOptions {
  /** What shows the article once the photo covers the screen. By default, the route change. */
  navigate?: () => Promise<unknown>
  /** Speed: 1 is the album's own. */
  pace?: number
  /** A copy of the hero photo that is already loading, to save a second download. */
  src?: string
  /** Longest wait (ms) for the hero photo before showing the article anyway. */
  heroWait?: number
}

/**
 * Goes "into" a stuck sticker: the album zooms until the sticker's photo fills
 * the screen, the route changes underneath, and the photo settles on the
 * article's hero. The photo lives in an overlay on <body> so it survives the
 * route change; whatever happens, the overlay is removed at the end.
 */
export function useStickerEnter() {
  const photoUrl = usePhotoUrl()
  const entrance = useEntrance()
  const error = useError()

  return async function enter(article: ArticleSummary, photo: HTMLElement, camera: HTMLElement, chrome: HTMLElement[], options: EnterOptions = {}) {
    const path = `/articulos/${article.slug}`
    const { navigate = () => navigateTo(path), pace = 1, heroWait = 1500 } = options
    if (entrance.active()) return
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return navigate()

    const vw = innerWidth, vh = innerHeight
    const r = photo.getBoundingClientRect()
    const scale = Math.max(vw / r.width, vh / r.height) * 1.02
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2
    const cam = camera.getBoundingClientRect()

    const overlay = document.createElement('div')
    overlay.setAttribute('aria-hidden', 'true')
    overlay.dataset.enter = ''
    overlay.style.cssText = 'position:fixed;inset:0;z-index:110;overflow:hidden'
    const back = document.createElement('div')
    back.style.cssText = 'position:absolute;inset:0;background:#000;opacity:0'
    // Same crop as the sticker, so the photo does not jump when it takes over.
    const box = document.createElement('div')
    const img = document.createElement('img')
    const need = Math.max(vw, vh * 0.75) * Math.min(devicePixelRatio, 2)
    img.src = options.src || photoUrl(article.hero.url, WIDTHS.find((w) => w >= need) ?? 2048)
    img.alt = ''
    const w = r.width * scale, h = r.height * scale
    box.style.cssText = `position:absolute;overflow:hidden;width:${w}px;height:${h}px;left:${(vw - w) / 2}px;top:${(vh - h) / 2}px;opacity:0`
    img.style.cssText = 'position:absolute;max-width:none;object-fit:cover'
    Object.assign(img.style, cropStyle(article.sticker?.crop))
    box.append(img)
    overlay.append(back, box)
    document.body.append(overlay)
    entrance.begin()

    try {
      void preloadRouteComponents(path)
      void img.decode().then(() => gsap.to(box, { opacity: 1, duration: 0.25 / pace })).catch(() => {})

      const move = { duration: 0.95 / pace, ease: 'power3.inOut' }
      gsap.set(camera, { transformOrigin: `${cx - cam.left}px ${cy - cam.top}px` })
      if (chrome.length) gsap.to(chrome, { opacity: 0, duration: 0.3 / pace })
      gsap.to(camera, { scale, x: vw / 2 - cx, y: vh / 2 - cy, ...move })
      gsap.to(back, { opacity: 1, duration: 0.35 / pace, delay: 0.6 / pace })
      await gsap.fromTo(box, { scale: 1 / scale, x: cx - vw / 2, y: cy - vh / 2 }, { scale: 1, x: 0, y: 0, ...move })

      // Keep drifting so a slow connection never looks frozen.
      const drift = gsap.to(box, { scale: 1.06, duration: 6, ease: 'none' })
      await navigate()

      const until = performance.now() + HERO_TIMEOUT
      let hero: HTMLElement | null = null
      while (!hero && !error.value && performance.now() < until) {
        await frame()
        hero = document.querySelector<HTMLElement>('.hero__media')
      }
      drift.kill()
      if (hero) {
        const heroImg = hero.querySelector('img')
        const to = hero.getBoundingClientRect()
        await Promise.all([
          gsap.to(box, { left: to.left, top: to.top, width: to.width, height: to.height, scale: 1, duration: 0.6 / pace, ease: 'power3.inOut' }),
          gsap.to(img, {
            left: '0%', top: '0%', width: '100%', height: '100%',
            objectPosition: heroImg ? getComputedStyle(heroImg).objectPosition : '50% 22%',
            duration: 0.6 / pace, ease: 'power3.inOut',
          }),
          gsap.to(back, { opacity: 0, duration: 0.5 / pace, delay: 0.1 / pace }),
          Promise.race([heroImg?.decode().catch(() => {}), wait(heroWait)]),
        ])
      }
      entrance.finish()
      await gsap.to(overlay, { opacity: 0, duration: 0.3 / pace })
    } finally {
      entrance.finish()
      overlay.remove()
    }
  }
}
