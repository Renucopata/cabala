import gsap from 'gsap'
import { approach, boardHeight, flickTo, pose, ripple, room, SPINE, type Room } from '~/utils/bookcase'

/**
 * Runs the bookcase. A finger (drag, wheel, arrows or a tap) moves along the
 * spines, tipping the ones it passes; where it stops, that magazine is taken out.
 * Every magazine has its own spring, so one can go back while the next comes
 * out, and changing your mind halfway never jumps.
 */
export function useBookcase(stage: Ref<HTMLElement | null>, count: number, start: number) {
  /** The magazine nearest the finger, the one in the hand (if any), and those whose cover is needed. */
  const current = ref(start)
  const held = ref<number | null>(null)
  const covers = ref(new Set<number>([start]))
  const ready = ref(false)

  const books: (HTMLElement | null)[] = []
  const marks: (HTMLElement | null)[] = []
  let markAt: number[] = []
  let r: Room = room(360, 500)
  let still = false // reduced motion

  let pos = start, target = start
  let stir = 0, hover = -1
  let free = false // the finger is on the shelf (drag or wheel)
  let look = { x: 0, y: 0 }, lookTo = { x: 0, y: 0 }
  const out = new Float64Array(count), outV = new Float64Array(count), tip = new Float64Array(count)
  let seen = new Set<number>()
  let running = false

  function wantCovers(i: number, spread: number) {
    const next = new Set(covers.value)
    for (let k = Math.max(0, i - spread); k <= Math.min(count - 1, i + spread); k++) next.add(k)
    if (next.size !== covers.value.size) covers.value = next
  }

  function draw() {
    const reach = Math.ceil(r.width / 2 / r.pitch) + 3
    const now = new Set<number>()
    for (let i = Math.max(0, Math.floor(pos) - reach); i <= Math.min(count - 1, Math.ceil(pos) + reach); i++) now.add(i)
    for (const i of seen) if (out[i]! > 0.001) now.add(i)
    for (const i of seen) if (!now.has(i) && books[i]) books[i]!.style.visibility = 'hidden'
    for (const i of now) {
      const el = books[i]
      if (!el) continue
      const p = pose(i - pos, out[i]!, Math.max(tip[i]!, ripple(i - pos) * stir), r)
      const turn = p.turn + look.x * 9 * out[i]!
      const lean = -p.lean + look.y * 5 * out[i]!
      el.style.visibility = 'visible'
      el.style.transform = `translate3d(${p.x.toFixed(2)}px,${p.y.toFixed(2)}px,${p.z.toFixed(2)}px) rotateX(${lean.toFixed(2)}deg) rotateY(${turn.toFixed(2)}deg) scale3d(${p.thick.toFixed(4)},${p.scale.toFixed(4)},${p.scale.toFixed(4)})`
    }
    seen = now
    marks.forEach((el, k) => { if (el) el.style.transform = `translateX(${((markAt[k]! - pos) * r.pitch).toFixed(2)}px)` })
  }

  function tick(_t: number, ms: number) {
    const dt = Math.min(ms, 50) / 1000
    const before = pos
    if (!free) pos = still ? target : approach(pos, target, 6.5, dt)
    if (!free && Math.abs(pos - target) < 0.002) pos = target
    const speed = Math.abs(pos - before) / Math.max(dt, 0.001)
    stir = still ? 0 : approach(stir, free || speed > 0.8 ? 1 : 0, free ? 14 : 7, dt)

    const near = Math.max(0, Math.min(count - 1, Math.round(pos)))
    if (near !== current.value) {
      current.value = near
      if (speed < 18) wantCovers(near, 1)
    }
    // Reaching starts just before the finger stops, so the two moves flow into one.
    const pick = !free && Math.abs(pos - target) < 0.75 ? target : null
    if (pick !== held.value) {
      held.value = pick
      if (pick !== null) wantCovers(pick, 2)
    }

    let busy = free || pos !== target || stir > 0.002
    for (const i of seen) {
      const to = i === pick ? 1 : 0
      if (still) { out[i] = to; outV[i] = 0 } else {
        // Critically damped: no overshoot. Two half steps keep it steady at low frame rates.
        const w = to ? 6.4 : 9.5
        for (let s = 0; s < 2; s++) {
          outV[i]! += (w * w * (to - out[i]!) - 2 * w * outV[i]!) * (dt / 2)
          out[i]! += outV[i]! * (dt / 2)
        }
        if (Math.abs(to - out[i]!) < 0.0008 && Math.abs(outV[i]!) < 0.004) { out[i] = to; outV[i] = 0 } else busy = true
      }
      const tipTo = i === hover && i !== pick && !free ? 0.6 : 0
      tip[i] = still ? tipTo : approach(tip[i]!, tipTo, 12, dt)
      if (Math.abs(tip[i]! - tipTo) > 0.004) busy = true
      else tip[i] = tipTo
    }
    look.x = approach(look.x, lookTo.x, 6, dt)
    look.y = approach(look.y, lookTo.y, 6, dt)
    if (Math.abs(look.x - lookTo.x) + Math.abs(look.y - lookTo.y) > 0.004) busy = true
    draw()
    if (!busy) { gsap.ticker.remove(tick); running = false }
  }
  function wake() {
    if (running || !ready.value) return
    running = true
    gsap.ticker.add(tick)
  }

  function goTo(i: number) {
    free = false
    target = Math.max(0, Math.min(count - 1, i))
    wantCovers(target, 1)
    wake()
  }
  const step = (by: number) => goTo(target + by)

  // Dragging. Sideways only: up and down still scroll the page.
  let from: { x: number; pos: number; id: number } | null = null
  let trail: { t: number; x: number }[] = []
  let dragged = false
  function onDown(e: PointerEvent) {
    if (e.button !== 0) return
    from = { x: e.clientX, pos, id: e.pointerId }
    trail = [{ t: e.timeStamp, x: e.clientX }]
    dragged = false
  }
  function onMove(e: PointerEvent) {
    if (e.pointerType === 'mouse' && !from && stage.value) {
      const b = stage.value.getBoundingClientRect()
      lookTo = { x: ((e.clientX - b.left) / b.width - 0.5) * 2, y: ((e.clientY - b.top) / b.height - 0.5) * -2 }
      const i = Number((e.target as HTMLElement).closest<HTMLElement>('[data-book]')?.dataset.book ?? -1)
      hover = i
      if (!still) wake()
    }
    if (!from || e.pointerId !== from.id) return
    const dx = e.clientX - from.x
    if (!free) {
      if (Math.abs(dx) < 6) return
      free = dragged = true
      from.x = e.clientX // no jump after the first few pixels
      stage.value?.setPointerCapture(e.pointerId)
      hover = -1
      wake()
      return
    }
    trail.push({ t: e.timeStamp, x: e.clientX })
    while (trail.length > 2 && e.timeStamp - trail[0]!.t > 90) trail.shift()
    const raw = from.pos - dx / r.pitch
    // Past the ends the shelf resists.
    pos = raw < 0 ? raw * 0.25 : raw > count - 1 ? count - 1 + (raw - count + 1) * 0.25 : raw
    wake()
  }
  function onUp(e: PointerEvent) {
    if (!from || e.pointerId !== from.id) return
    from = null
    if (!free) return
    const a = trail[0]!, b = trail.at(-1)!
    const paused = e.timeStamp - b.t > 90
    const v = paused || b.t === a.t ? 0 : -((b.x - a.x) / (b.t - a.t)) * 1000 / r.pitch
    goTo(flickTo(pos, v, count))
  }

  let wheelEnd: ReturnType<typeof setTimeout> | undefined
  function onWheel(e: WheelEvent) {
    if (e.ctrlKey) return // pinch zoom
    const d = (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) * (e.deltaMode === 1 ? 24 : 1)
    if (!d) return
    e.preventDefault()
    clearTimeout(wheelEnd)
    if (still) return goTo(target + Math.sign(d))
    if (!free) { free = true; target = pos }
    target = Math.max(0, Math.min(count - 1, target + d / r.pitch * 0.32))
    // The wheel comes in steps; follow them smoothly.
    gsap.to({ p: pos }, { p: target, duration: 0.16, ease: 'power2.out', overwrite: false, onUpdate() { if (free && !from) pos = this.targets()[0].p } })
    wheelEnd = setTimeout(() => goTo(Math.round(target)), 170)
    wake()
  }

  /** True when a click ended a drag and must not count as a tap. */
  const wasDrag = () => { const d = dragged; dragged = false; return d }

  function measure() {
    if (!stage.value) return
    r = room(stage.value.clientWidth, stage.value.clientHeight)
    const s = stage.value.style
    s.setProperty('--held', `${r.held}px`)
    s.setProperty('--stood', `${r.stood}px`)
    s.setProperty('--board', `${boardHeight(stage.value.clientHeight)}px`)
    s.setProperty('--spine', `${SPINE}px`)
    draw()
    wake()
  }

  let ro: ResizeObserver | null = null
  onMounted(() => {
    still = matchMedia('(prefers-reduced-motion: reduce)').matches
    ready.value = true
    ro = new ResizeObserver(measure)
    ro.observe(stage.value!)
    stage.value!.addEventListener('wheel', onWheel, { passive: false })
    wantCovers(start, 2)
    measure()
  })
  onBeforeUnmount(() => {
    ro?.disconnect()
    clearTimeout(wheelEnd)
    gsap.ticker.remove(tick)
    stage.value?.removeEventListener('wheel', onWheel)
  })

  return {
    current, held, covers, ready, goTo, step, wasDrag,
    setBook: (i: number, el: unknown) => { books[i] = el as HTMLElement | null },
    setMark: (k: number, at: number, el: unknown) => { marks[k] = el as HTMLElement | null; markAt[k] = at },
    handlers: { onPointerdown: onDown, onPointermove: onMove, onPointerup: onUp, onPointercancel: onUp, onPointerleave: () => { hover = -1; lookTo = { x: 0, y: 0 }; if (!still) wake() } },
  }
}
