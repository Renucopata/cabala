import gsap from 'gsap'
import { spreadOf, stepPage } from '~/utils/album'

const WIDE = '(min-width: 960px)'

/**
 * Turns the album's pages like stiff card, hinged at the fold. Leaves are found
 * by `data-leaf`: "open" (the opening page), the page index, or "end".
 */
export function useAlbumTurn(book: Ref<HTMLElement | null>, page: Ref<number>, pages: number) {
  const turning = ref(false)
  const wide = ref(false)
  let query: MediaQueryList | null = null
  const onQuery = () => (wide.value = query!.matches)
  onMounted(() => {
    query = matchMedia(WIDE)
    onQuery()
    query.addEventListener('change', onQuery)
  })
  onBeforeUnmount(() => query?.removeEventListener('change', onQuery))
  const leaf = (id: number | string) => book.value?.querySelector<HTMLElement>(`[data-leaf="${id}"]`) ?? null
  const left = (spread: number) => leaf(spread === 0 ? 'open' : spread * 2 - 1)
  const right = (spread: number) => leaf(spread * 2 < pages ? spread * 2 : 'end')

  async function goTo(next: number) {
    if (turning.value || next === page.value || next < 0 || next >= pages) return
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || (wide.value && spreadOf(next) === spreadOf(page.value))) {
      page.value = next
      return
    }

    turning.value = true
    const fwd = next > page.value
    const touched: HTMLElement[] = []
    // Stack order while turning: the resting pages below, the moving ones above.
    const show = (el: HTMLElement | null, z: number) => {
      if (!el) return
      touched.push(el)
      gsap.set(el, { visibility: 'visible', zIndex: z })
    }
    const tl = gsap.timeline()
    if (wide.value) {
      const a = spreadOf(page.value), b = spreadOf(next)
      const lift = fwd ? right(a) : left(a) // leaves the side we turn from
      const land = fwd ? left(b) : right(b) // its other face
      const rest = fwd ? left(a) : right(a)
      const under = fwd ? right(b) : left(b)
      show(rest, 1); show(under, 1); show(lift, 3); show(land, 3)
      const dir = fwd ? -1 : 1
      tl.fromTo(lift, { rotationY: 0, transformOrigin: fwd ? '0% 50%' : '100% 50%' }, { rotationY: 90 * dir, duration: 0.38, ease: 'power2.in' })
        .fromTo(land, { rotationY: -90 * dir, transformOrigin: fwd ? '100% 50%' : '0% 50%' }, { rotationY: 0, duration: 0.42, ease: 'power2.out', immediateRender: true })
    } else {
      const from = leaf(page.value), to = leaf(next)
      show(fwd ? to : from, 1)
      show(fwd ? from : to, 3)
      tl.fromTo(fwd ? from : to,
        { rotationY: fwd ? 0 : -100, transformOrigin: '0% 50%' },
        { rotationY: fwd ? -100 : 0, duration: 0.6, ease: fwd ? 'power2.in' : 'power2.out' })
    }
    await tl
    page.value = next
    await nextTick()
    gsap.set(touched, { clearProps: 'all' })
    turning.value = false
  }

  const step = (dir: 1 | -1) => stepPage(page.value, dir, pages, wide.value)
  const turn = (dir: 1 | -1) => goTo(step(dir))
  const canTurn = (dir: 1 | -1) => !turning.value && step(dir) !== page.value

  // Swipe the paper sideways. Vertical gestures are left to the browser.
  let start: { x: number; y: number; id: number } | null = null
  const onSwipeStart = (e: PointerEvent) => {
    if (e.isPrimary && e.pointerType !== 'mouse') start = { x: e.clientX, y: e.clientY, id: e.pointerId }
  }
  const onSwipeEnd = (e: PointerEvent) => {
    if (!start || e.pointerId !== start.id) return
    const dx = e.clientX - start.x, dy = e.clientY - start.y
    start = null
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.5) void turn(dx < 0 ? 1 : -1)
  }

  return { wide, turn, canTurn, goTo, onSwipeStart, onSwipeEnd }
}
