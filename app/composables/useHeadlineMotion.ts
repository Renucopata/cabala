import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

/**
 * Headline choreography: wide lines stretch open, condensed lines rise like a
 * flag being raised. On scroll the wide lines squeeze a little. The text is
 * real text throughout; nothing runs with reduced motion.
 */
export function useHeadlineMotion(hero: Ref<HTMLElement | null>, title: Ref<HTMLElement | null>) {
  let ctx: gsap.Context | null = null

  onMounted(() => {
    if (!hero.value || !title.value || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    gsap.registerPlugin(ScrollTrigger)

    // While the intro or the album zoom covers the hero, the lines wait (hidden) until it can be seen.
    const intro = useIntro()
    const entrance = useEntrance()
    const waiting = intro.active() || entrance.active()
    const revealed = intro.active() ? intro.done.then(() => entrance.done()) : entrance.done()

    ctx = gsap.context(() => {
      const wide = title.value!.querySelectorAll<HTMLElement>('.line--wide')
      const tall = title.value!.querySelectorAll<HTMLElement>('.line--tall')

      const enter = gsap.timeline({ paused: waiting })
      enter.fromTo(wide, { '--stretch': '58%', opacity: 0 }, { '--stretch': '150%', opacity: 1, duration: 1.2, ease: 'expo.out', stagger: 0.12 }, 0)
      enter.fromTo(tall, { scaleY: 0, transformOrigin: '50% 100%' }, { scaleY: 1, duration: 1, ease: 'expo.out', stagger: 0.12 }, 0.18)
      if (waiting) revealed.then(() => enter.play())

      gsap.to(wide, {
        '--stretch': '112%',
        ease: 'none',
        scrollTrigger: { trigger: hero.value!, start: 'top top', end: 'bottom top', scrub: true },
      })
    }, hero.value)
  })

  onBeforeUnmount(() => ctx?.revert())
}
