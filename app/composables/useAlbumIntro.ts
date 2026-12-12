import gsap from 'gsap'
import { BALL_BOX } from '~/brand/logo-paths'
import { BALL_EMPTY_Y, BALL_FULL_Y, WAVE } from '~/utils/intro-ball'

const LOGO_RATIO = 312 / 525

/**
 * The full first-visit intro (about 7 s). The ball bounces and fills, the
 * letters land, a line draws the album around them; it rests a moment, opens,
 * one page turns, and the camera goes in. The album is the real one, scaled
 * down under a cover, so the last frame is already the live page.
 */
export function useAlbumIntro(root: Ref<HTMLElement | null>, book: Ref<HTMLElement | null>) {
  const intro = useIntro()
  /** The extra pieces (cover, loose page, night) exist until the intro is over. */
  const playing = ref(true)
  let tl: gsap.core.Timeline | null = null
  let size = ''
  const measure = () => `${book.value?.offsetWidth}x${book.value?.offsetHeight}`
  // Rotating the phone moves the album, so cut to the end. Phones also fire "resize" when
  // the address bar hides; that leaves the album alone, and so do we.
  const onResize = () => { if (measure() !== size) tl?.progress(1) }

  function end() {
    window.removeEventListener('resize', onResize)
    intro.finish()
    if (root.value) {
      gsap.set([book.value, ...root.value.querySelectorAll('[data-chrome], .tray__item')], { clearProps: 'all' })
    }
    playing.value = false
  }

  onMounted(() => {
    if (!intro.active() || !root.value || !book.value) { playing.value = false; return }
    intro.start()
    size = measure()
    window.addEventListener('resize', onResize)

    const q = gsap.utils.selector(root.value)
    const vw = innerWidth, vh = innerHeight
    const wide = matchMedia('(min-width: 960px)').matches
    const b = book.value.getBoundingClientRect()
    const pageW = wide ? b.width / 2 : b.width
    const scale = Math.min((vh * 0.6) / b.height, (vw * 0.64) / pageW)
    const w = pageW * scale, h = b.height * scale
    const bookX = b.left + b.width / 2, bookY = b.top + b.height / 2
    // Closed, only the right-hand page shows on wide screens: centre that half.
    const closed = { x: vw / 2 - bookX - (wide ? w / 2 : 0), y: vh / 2 - bookY, scale }

    const left = vw / 2 - w / 2, top = vh / 2 - h / 2
    Object.assign(q('.intro__frame')[0]!.style, { left: `${left}px`, top: `${top}px`, width: `${w}px`, height: `${h}px` })
    const mast = w * 0.56

    const ball = q('.intro__ball')
    const ballOrigin = `${(BALL_BOX.minX + BALL_BOX.maxX) / 2} ${BALL_BOX.maxY}`
    const bounce = gsap.timeline()
    bounce
      .to(ball, { scaleX: 1.12, scaleY: 0.84, svgOrigin: ballOrigin, duration: 0.2, ease: 'power1.out' })
      .to(ball, { y: -150, scaleX: 0.94, scaleY: 1.08, duration: 0.42, ease: 'power2.out' })
      .to(ball, { y: 0, scaleX: 1, scaleY: 1, duration: 0.36, ease: 'power2.in' })
      .to(ball, { scaleX: 1.16, scaleY: 0.8, duration: 0.09, yoyo: true, repeat: 1, ease: 'power1.out' })
      .to(ball, { y: -70, duration: 0.29, ease: 'power2.out' })
      .to(ball, { y: 0, duration: 0.25, ease: 'power2.in' })
      .to(ball, { scaleX: 1.08, scaleY: 0.9, duration: 0.07, yoyo: true, repeat: 1 })
      .to(ball, { y: -20, duration: 0.14, ease: 'power2.out' })
      .to(ball, { y: 0, duration: 0.13, ease: 'power2.in' })
    q('.intro__liquid').forEach((el, i) => {
      bounce.fromTo(el, { y: BALL_EMPTY_Y }, { y: BALL_FULL_Y, duration: 1.55 - i * 0.15, ease: 'power1.inOut' }, 0.15 + i * 0.24)
    })
    bounce.fromTo(q('.intro__wave'), { x: 0 }, { x: -WAVE, duration: 0.75, ease: 'none', repeat: 2 }, 0)
    bounce.to(q('.intro__ball-line'), { opacity: 0, duration: 0.3 }, 1.8)

    gsap.set(book.value, { ...closed, transformOrigin: '50% 50%', clipPath: 'inset(100% -30% -30% -30%)' })

    tl = gsap.timeline({ onComplete: end })
    // A phone that took long to start gets the short version of the wait.
    if (performance.now() > 4000) tl.timeScale(1.5)
    tl.add(bounce)
      .fromTo(q('.intro__letter'),
        { y: 70, scaleY: 0.2, opacity: 0, transformOrigin: '50% 100%' },
        { y: 0, scaleY: 1, opacity: 1, duration: 0.6, ease: 'back.out(2.2)', stagger: 0.085 }, '-=0.2')

      // The album is drawn around the logo, which becomes its masthead.
      .addLabel('draw', '>+0.05')
      .to(q('.intro__logo'), { width: mast, top: top + w * 0.07 + (mast * LOGO_RATIO) / 2, duration: 0.85, ease: 'power3.inOut' }, 'draw')
      .to(q('.intro__frame rect'), { strokeDashoffset: 0, duration: 0.85, ease: 'power2.inOut' }, 'draw')
      .set(book.value, { opacity: 1 }, 'draw')
      .set(q('.cover__logo'), { opacity: 0 }, 'draw')
      .to(book.value, { clipPath: 'inset(-30% -30% -30% -30%)', duration: 0.7, ease: 'power2.inOut' }, 'draw+=0.6')
      .set(q('.cover__logo'), { opacity: 1 })
      .set(q('.intro__logo, .intro__frame'), { opacity: 0 })
      .set(book.value, { clipPath: 'none' })
      .to(book.value, { rotationY: -15, rotationX: 6, transformPerspective: 1300, duration: 0.6, ease: 'power2.out' })

      // It rests, then opens; the loose page follows the cover.
      .addLabel('open', '>+0.25')
      .to(book.value, { rotationY: 0, rotationX: 0, x: wide ? vw / 2 - bookX : closed.x + w * 0.12, duration: 0.95, ease: 'power2.inOut' }, 'open')
      .to(q('.cover'), { rotationY: -180, duration: 0.95, ease: 'power2.inOut' }, 'open')
      .to(q('.flap'), { rotationY: -180, duration: 0.85, ease: 'power2.inOut' }, 'open+=0.5')
      .set(q('.flap'), { zIndex: 9 }, 'open+=0.92')

      // In we go.
      .addLabel('in', 'open+=1.2')
      .to(book.value, { x: 0, y: 0, scale: 1, duration: 1.1, ease: 'power3.inOut' }, 'in')
      .to(q('.intro__bg'), { opacity: 0, duration: 0.7, ease: 'power1.inOut' }, 'in+=0.2')
      .to(q('.block'), { opacity: 0, duration: 0.5 }, 'in+=0.5')
      .fromTo(q('[data-chrome]'), { opacity: 0 }, { opacity: 1, duration: 0.4 }, 'in+=0.6')
      .fromTo(q('.tray__item'), { y: 190 }, { y: 0, duration: 0.6, ease: 'back.out(1.3)', stagger: 0.06 }, 'in+=0.65')
    // On phones the turned cover ends up beside the screen; let it go so no edge shows.
    if (!wide) tl.to(q('.cover__face, .flap__face'), { opacity: 0, duration: 0.4 }, 'in+=0.4')
    if (import.meta.dev) (window as unknown as { __intro: gsap.core.Timeline }).__intro = tl
  })

  onBeforeUnmount(() => {
    tl?.kill()
    window.removeEventListener('resize', onResize)
    if (playing.value) intro.finish()
  })

  return { playing, skip: () => tl?.timeScale(4) }
}
