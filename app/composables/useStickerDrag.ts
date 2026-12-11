import gsap from 'gsap'

type Options = {
  root: Ref<HTMLElement | null>
  book: Ref<HTMLElement | null>
  /** The sticker has landed on its space: swap the moving copy for the real one. */
  onLand: (slug: string) => Promise<void>
}

const LIFT = 8 // px before a press becomes a drag

/**
 * Picks stickers up from the tray. The tray keeps its native sideways scroll
 * (`touch-action: pan-x`), so on touch only a mostly vertical pull lifts one.
 * What moves is a copy, drawn at the size of its space so it lands sharp.
 */
export function useStickerDrag({ root, book, onLand }: Options) {
  const dragging = ref<string | null>(null)
  let lastDrag = -Infinity
  let abort: (() => void) | null = null
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches

  function lift(source: HTMLElement, slug: string) {
    const slot = root.value?.querySelector<HTMLElement>(`[data-slot="${slug}"]`)
    const sticker = source.querySelector<HTMLElement>('.sticker')
    if (!root.value || !slot || !sticker) return null

    const from = source.getBoundingClientRect()
    const w = slot.offsetWidth, h = slot.offsetHeight
    const ghost = sticker.cloneNode(true) as HTMLElement
    ghost.dataset.ghost = slug
    ghost.style.cssText = `position:fixed;left:0;top:0;width:${w}px;z-index:40;pointer-events:none;will-change:transform;filter:drop-shadow(0 18px 18px rgb(0 0 0 / .5))`
    root.value.append(ghost)
    const home = { x: from.left + from.width / 2 - w / 2, y: from.top + from.height / 2 - h / 2, scale: from.width / w }
    gsap.set(ghost, home)
    dragging.value = slug

    const xTo = gsap.quickTo(ghost, 'x', { duration: 0.18, ease: 'power3.out' })
    const yTo = gsap.quickTo(ghost, 'y', { duration: 0.18, ease: 'power3.out' })
    const rTo = gsap.quickTo(ghost, 'rotation', { duration: 0.35, ease: 'power3.out' })
    let grown = false
    let lastX: number | null = null

    const drop = () => { ghost.remove(); dragging.value = null }
    return {
      follow(x: number, y: number, touch: boolean) {
        if (!grown) { grown = true; gsap.to(ghost, { scale: 1.05, duration: 0.25, ease: 'back.out(2)' }) }
        xTo(x - w / 2)
        yTo(y - h * (touch ? 0.72 : 0.5)) // keep it visible above the finger
        rTo(gsap.utils.clamp(-14, 14, (x - (lastX ?? x)) * 1.6))
        lastX = x
        ghost.style.setProperty('--sheen', String(gsap.utils.clamp(0, 1, x / innerWidth)))
      },
      async land(arc: boolean) {
        gsap.killTweensOf(ghost)
        const to = slot.getBoundingClientRect()
        const tilt = Number.parseFloat(slot.style.getPropertyValue('--tilt')) || 0
        const target = { x: to.left + to.width / 2 - w / 2, y: to.top + to.height / 2 - h / 2 }
        if (!reduced()) {
          if (arc) {
            gsap.to(ghost, { '--sheen': 1, duration: 0.6 })
            gsap.to(ghost, { x: target.x, rotation: tilt, duration: 0.55, ease: 'power2.inOut' })
            await gsap.to(ghost, { y: target.y, scale: 1.16, duration: 0.55, ease: 'back.out(1.2)' })
          } else {
            await gsap.to(ghost, { ...target, rotation: tilt, scale: 1.14, duration: 0.28, ease: 'power3.out' })
          }
          // Pressed flat against the paper.
          await gsap.to(ghost, { scale: 1, filter: 'drop-shadow(0 1px 1px rgb(0 0 0 / .4))', duration: 0.16, ease: 'power4.in' })
        }
        try { await onLand(slug) } finally { drop() }
      },
      async goHome() {
        gsap.killTweensOf(ghost)
        if (!reduced()) await gsap.to(ghost, { ...home, rotation: 0, duration: 0.4, ease: 'back.out(1.3)' })
        drop()
      },
      drop,
    }
  }

  function onPointerDown(e: PointerEvent, slug: string) {
    if (e.button !== 0 || !e.isPrimary || e.ctrlKey || e.metaKey || dragging.value) return
    const source = e.currentTarget as HTMLElement
    const touch = e.pointerType !== 'mouse'
    let ghost: ReturnType<typeof lift> = null

    const move = (ev: PointerEvent) => {
      if (ev.pointerId !== e.pointerId) return
      if (!ghost) {
        const dx = ev.clientX - e.clientX, dy = ev.clientY - e.clientY
        if (Math.hypot(dx, dy) < LIFT || (touch && Math.abs(dx) > Math.abs(dy))) return
        ghost = lift(source, slug)
        if (!ghost) return stop()
      }
      ghost.follow(ev.clientX, ev.clientY, touch)
    }
    const stop = () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', cancel)
      abort = null
    }
    const up = (ev: PointerEvent) => {
      if (ev.pointerId !== e.pointerId) return
      stop()
      if (!ghost) return
      lastDrag = performance.now()
      const b = book.value?.getBoundingClientRect()
      const over = b && ev.clientX >= b.left && ev.clientX <= b.right && ev.clientY >= b.top && ev.clientY <= b.bottom
      void (over ? ghost.land(false) : ghost.goHome())
    }
    const cancel = (ev: PointerEvent) => {
      if (ev.pointerId !== e.pointerId) return
      stop()
      void ghost?.goHome()
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', cancel)
    abort = () => { stop(); ghost?.drop() }
  }

  /** Tap, click or Enter: the sticker flies to its space by itself. */
  function onClick(e: MouseEvent, slug: string) {
    if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || e.button !== 0) return
    e.preventDefault()
    if (dragging.value || performance.now() - lastDrag < 400) return
    void lift(e.currentTarget as HTMLElement, slug)?.land(true)
  }

  onBeforeUnmount(() => abort?.())
  return { dragging, onPointerDown, onClick }
}
