<script setup lang="ts">
import gsap from 'gsap'
import type { PenaltyAd } from '#shared/types/ads'
import { aimFromFlick, BALL, GOAL, keeperDive, resolveShot, type Point, type ShotResult } from '~/utils/penalty'

/**
 * Three penalties. Flick the ball, tap a spot in the goal or use the arrow keys.
 * Goals drop coins into a football money box, which cracks open into a bank card.
 * Only the ball takes the finger, so the page still scrolls everywhere else.
 */
const props = defineProps<{ ad: PenaltyAd; active: boolean }>()
const emit = defineEmits<{ interact: []; complete: [] }>()

const SHOTS = 3
const uid = useId()
const root = ref<HTMLElement | null>(null)
const results = ref<ShotResult[]>([])
const goals = computed(() => results.value.filter((r) => r === 'goal').length)
const call = ref('')
const hint = ref('Desliza la pelota hacia el arco')
const finale = ref(false)
let busy = false
let alive = true
let still = false
let ctx: gsap.Context | null = null

const $ = (sel: string) => root.value!.querySelectorAll(sel)
const CALLS: Record<ShotResult, string> = { goal: '¡Gol!', save: '¡Atajada!', miss: '¡Afuera!' }
/** Without animation everything lands at once, and only the pauses to read remain. */
const d = (s: number) => (still ? 0 : s)
const pause = (s: number) => new Promise((r) => setTimeout(r, s * 1000))

onMounted(() => {
  still = matchMedia('(prefers-reduced-motion: reduce)').matches
  ctx = gsap.context(() => {}, root.value!)
  reset()
})
onBeforeUnmount(() => { alive = false; ctx?.revert() })

function reset() {
  ctx?.add(() => {
    gsap.set($('.ball'), { x: BALL.x, y: BALL.y, scale: 1, rotation: 0, opacity: 1 })
    gsap.set($('.shade'), { x: BALL.x, y: BALL.y + 25, scale: 1, opacity: 0.35 })
    gsap.set($('.keeper'), { x: 200, y: GOAL.bottom + 2, rotation: 0, svgOrigin: '0 0' })
  })
}

async function shoot(aim: Point) {
  if (busy || results.value.length >= SHOTS) return
  busy = true
  hint.value = ''
  emit('interact')
  const diveX = keeperDive(aim)
  const result = resolveShot(aim, diveX)
  const lean = Math.abs(diveX - 200) < 22 ? 0 : Math.sign(diveX - 200)
  const lift = Math.max(0, (GOAL.bottom - 70 - aim.y) * 0.4)

  ctx!.add(() => {
    gsap.to($('.keeper'), { x: diveX - lean * 34, y: GOAL.bottom + 2 - lift - (lean ? 18 : 0), rotation: lean * 58, duration: d(0.4), delay: d(0.1), ease: 'power2.out' })
    gsap.to($('.shade'), { x: aim.x, y: GOAL.bottom + 4, scale: 0.4, opacity: 0.15, duration: d(0.5), ease: 'power1.out' })
    gsap.to($('.ball'), { x: aim.x, y: aim.y, scale: 0.46, rotation: 420 * Math.sign(aim.x - 199), duration: d(0.5), ease: 'power1.out' })
  })
  await pause(still ? 0.05 : 0.5)
  if (!alive) return

  call.value = CALLS[result]
  ctx!.add(() => {
    if (result === 'goal') {
      gsap.fromTo($('.net'), { scale: 1.07, svgOrigin: `${aim.x} ${aim.y}` }, { scale: 1, duration: d(0.6), ease: 'elastic.out(1.2, 0.3)' })
      gsap.to($('.ball'), { y: GOAL.bottom - 12, duration: d(0.5), ease: 'bounce.out' })
      gsap.fromTo($('.flash'), { opacity: still ? 0 : 0.75 }, { opacity: 0, duration: d(0.7) })
      const coin = $('.coin')
      gsap.set(coin, { x: aim.x, y: aim.y, opacity: 1, scaleX: 1 })
      gsap.to(coin, { scaleX: -1, duration: 0.14, repeat: 5, yoyo: true, ease: 'sine.inOut' })
      gsap.to(coin, { x: 52, duration: d(0.75), ease: 'power1.inOut' })
      gsap.to(coin, { y: 52, duration: d(0.75), ease: 'back.in(1.1)', onComplete: () => { gsap.set(coin, { opacity: 0 }) } })
      gsap.fromTo($('.box'), { scale: 1.22, svgOrigin: '52 52' }, { scale: 1, duration: d(0.5), delay: d(0.72), ease: 'elastic.out(1.2, 0.4)', immediateRender: false })
    } else if (result === 'save') {
      gsap.to($('.ball'), { x: aim.x + (aim.x < 200 ? -46 : 46), y: GOAL.bottom + 46, scale: 0.6, duration: d(0.5), ease: 'power1.in' })
    } else {
      gsap.to($('.ball'), { x: aim.x + (aim.x - 200) * 0.18, y: aim.y - 26, scale: 0.3, opacity: 0, duration: d(0.35), ease: 'none' })
    }
    gsap.fromTo($('.call'), { scale: 0.5, opacity: 0 }, { scale: 1, opacity: 1, duration: d(0.4), ease: 'back.out(2.5)' })
  })
  await pause(still ? 0.3 : 0.72)
  if (!alive) return
  results.value = [...results.value, result]
  await pause(0.7)
  if (!alive) return

  ctx!.add(() => { gsap.to($('.call'), { opacity: 0, duration: d(0.2) }) })
  if (results.value.length < SHOTS) {
    reset()
    ctx!.add(() => { gsap.from($('.ball'), { scale: 0, duration: d(0.35), ease: 'back.out(2)' }) })
    const left = SHOTS - results.value.length
    hint.value = left === 1 ? 'Te queda 1 penal' : `Te quedan ${left} penales`
    await pause(still ? 0 : 0.3)
    busy = false
  } else {
    await finish()
  }
}

/** The money box grows, shakes, cracks open and the card comes out. */
async function finish() {
  finale.value = true
  emit('complete')
  await nextTick()
  if (!alive) return
  ctx!.add(() => {
    const tl = gsap.timeline()
    if (still) { tl.set($('.egg'), { opacity: 0 }); return }
    tl.fromTo($('.final'), { opacity: 0 }, { opacity: 1, duration: 0.3 })
      .fromTo($('.egg'), { scale: 0.2, x: '-36%', y: '-38%' }, { scale: 1, x: 0, y: 0, duration: 0.6, ease: 'back.out(1.3)' }, 0)
      .to($('.egg'), { keyframes: { rotation: [0, -7, 7, -10, 10, -12, 12, 0] }, duration: 0.7, ease: 'none' })
      .to($('.crack'), { strokeDashoffset: 0, duration: 0.5, ease: 'power2.in' }, '<0.2')
      .addLabel('open')
      .set($('.crack'), { opacity: 0 }, 'open')
      .to($('.half--l'), { x: -190, y: 60, rotation: -50, opacity: 0, duration: 0.6, ease: 'power2.out' }, 'open')
      .to($('.half--r'), { x: 190, y: 60, rotation: 50, opacity: 0, duration: 0.6, ease: 'power2.out' }, 'open')
      .fromTo($('.card'), { scale: 0.2, rotationY: 540, opacity: 0 }, { scale: 1, rotationY: 0, opacity: 1, duration: 1.1, ease: 'power3.out' }, 'open')
      .fromTo($('.final__words'), { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.4 }, 'open+=0.6')
    $('.bit').forEach((el, i) => {
      const a = (i / 12) * Math.PI * 2
      tl.fromTo(el, { x: 0, y: 0, opacity: 1 }, { x: Math.cos(a) * 190, y: Math.sin(a) * 150 - 60, rotation: 360, duration: 0.5, ease: 'power2.out' }, 'open')
        .to(el, { y: '+=330', opacity: 0, duration: 0.8, ease: 'power2.in' }, 'open+=0.45')
    })
  })
}

async function again() {
  finale.value = false
  results.value = []
  call.value = ''
  hint.value = 'Desliza la pelota hacia el arco'
  await nextTick()
  reset()
  busy = false
}

// --- Ways to shoot ---------------------------------------------------------------
const toScene = (e: PointerEvent | MouseEvent): Point => {
  const r = root.value!.getBoundingClientRect()
  return { x: ((e.clientX - r.left) / r.width) * 400, y: ((e.clientY - r.top) / r.height) * 500 }
}
let from: (Point & { t: number }) | null = null
let flicked = false
function grab(e: PointerEvent) {
  if (busy || e.button !== 0) return
  flicked = false
  from = { ...toScene(e), t: e.timeStamp }
  ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
}
function drag(e: PointerEvent) {
  if (!from) return
  const p = toScene(e)
  const move = { x: p.x - from.x, y: p.y - from.y }
  // The shot leaves by itself once the finger has gone far enough; no need to let go.
  if (move.y < -105) return release(e)
  ctx?.add(() => { gsap.set($('.ball'), { x: BALL.x + move.x * 0.5, y: BALL.y + move.y * 0.5 }) })
}
function release(e: PointerEvent) {
  if (!from) return
  const p = toScene(e)
  const aim = aimFromFlick(BALL, { x: p.x - from.x, y: p.y - from.y }, e.timeStamp - from.t)
  from = null
  flicked = true
  if (aim) void shoot(aim)
  else { reset(); hint.value = 'Deslízala hacia arriba, con fuerza' }
}
function cancel() { from = null; reset() }

const spot = (x: number): Point => ({ x: x + (Math.random() - 0.5) * 30, y: GOAL.top + 40 + Math.random() * 70 })
function key(e: KeyboardEvent) {
  const x = { ArrowLeft: 100, ArrowUp: 200, ArrowRight: 300 }[e.key]
  if (x === undefined) return
  e.preventDefault()
  void shoot(spot(x))
}
/** Enter or a screen reader's "activate": any corner will do. */
function press(e: MouseEvent) {
  if (e.detail === 0 && !flicked) void shoot(spot([100, 200, 300][Math.floor(Math.random() * 3)]!))
  flicked = false
}
const tapGoal = (e: MouseEvent) => void shoot(toScene(e))

// --- The card follows the finger ---------------------------------------------------
function tilt(e: PointerEvent) {
  if (still) return
  const r = (e.currentTarget as HTMLElement).getBoundingClientRect()
  const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5
  ctx?.add(() => { gsap.to($('.card__in'), { rotationY: x * 46, rotationX: -y * 34, '--glare': `${50 + x * 90}%`, duration: 0.4, ease: 'power2.out' }) })
}
</script>

<template>
  <div ref="root" class="pen">
    <svg class="pen__scene" viewBox="0 0 400 500" aria-hidden="true">
      <defs>
        <pattern :id="`${uid}-net`" width="15" height="15" patternUnits="userSpaceOnUse"><path d="M0 0H15M0 0V15" stroke="#fff" stroke-width="1.5" fill="none" opacity=".62" /></pattern>
        <pattern :id="`${uid}-fans`" width="26" height="22" patternUnits="userSpaceOnUse">
          <g fill="#2f7f5f"><circle cx="6" cy="6" r="4.4" /><circle cx="19" cy="17" r="4.4" /></g>
          <circle cx="19" cy="6" r="4.4" fill="#1c6247" /><circle cx="6" cy="17" r="4.4" fill="#ffc72c" opacity=".55" />
        </pattern>
        <clipPath :id="`${uid}-box`"><circle cx="52" cy="52" r="30" /></clipPath>
        <clipPath :id="`${uid}-grass`"><path d="M0 250H400V500H0Z" /></clipPath>
      </defs>

      <rect width="400" height="260" fill="#002a1b" />
      <rect y="14" width="400" height="196" :fill="`url(#${uid}-fans)`" />
      <rect y="206" width="400" height="46" :fill="ad.sponsor.colors.accent" />
      <text v-for="x in [62, 200, 338]" :key="x" :x="x" y="242" text-anchor="middle" class="pen__led" :fill="ad.sponsor.colors.accentInk">{{ ad.sponsor.name }}</text>
      <g :clip-path="`url(#${uid}-grass)`">
        <rect y="250" width="400" height="250" fill="#0d8a4a" />
        <path v-for="i in 4" :key="i" :d="`M${200 + (i - 2.5) * 110 - 27} 250h55L${200 + (i - 2.5) * 260 + 65} 500h-130Z`" fill="#0a7a40" />
        <path d="M8 264H392M-60 372H460M62 264 10 318H390L338 264" fill="none" stroke="#fff" stroke-width="3.5" opacity=".85" />
        <ellipse :cx="BALL.x" :cy="BALL.y + 26" rx="9" ry="3" fill="#fff" />
      </g>

      <g class="net">
        <path :d="`M${GOAL.left} ${GOAL.top}H${GOAL.right}V${GOAL.bottom}H${GOAL.left}Z`" :fill="`url(#${uid}-net)`" />
      </g>
      <path :d="`M${GOAL.left} ${GOAL.bottom + 3}V${GOAL.top}H${GOAL.right}V${GOAL.bottom + 3}`" fill="none" stroke="#fff" stroke-width="8" stroke-linejoin="round" />

      <g class="keeper">
        <g class="keeper__sway" stroke-linecap="round" stroke-linejoin="round" fill="none">
          <path d="M-9-44-14-22-11-2M9-44 14-22 11-2" stroke="#b5714a" stroke-width="10" />
          <path d="M-13-15-11-3H-18M13-15 11-3H18" stroke="#fff" stroke-width="9" />
          <path d="M-9-46-12-32M9-46 12-32" stroke="#111" stroke-width="15" />
          <path d="M-14-80-31-96-35-118M14-80 31-96 35-118" stroke="#ff5a1f" stroke-width="11" />
          <path d="M-12-82H12L9-48H-9Z" fill="#ff5a1f" stroke="#ff5a1f" stroke-width="9" />
          <path d="M-36-124V-120M36-124V-120" stroke="#fff" stroke-width="16" />
          <path d="M0-90V-94" stroke="#b5714a" stroke-width="9" />
          <circle cy="-103" r="12" fill="#c98258" />
          <path d="M-12-105A12 12 0 0 1 12-105C6-111-4-111-12-105Z" fill="#111" stroke="#111" stroke-width="2" />
        </g>
      </g>

      <rect class="flash" width="400" height="260" fill="#fff" opacity="0" />

      <!-- The money box: a football that fills with each goal. -->
      <g class="box">
        <circle cx="52" cy="52" r="34" fill="#000" />
        <g :clip-path="`url(#${uid}-box)`">
          <rect x="20" y="20" width="64" height="64" fill="#0b5a3c" />
          <rect class="box__fill" x="20" y="22" width="64" height="62" :fill="ad.sponsor.colors.accent" :style="{ transform: `translateY(${62 - goals * 20.7}px)` }" />
          <path d="M52 38 65 47.5 60 63H44L39 47.5ZM52 38V20M65 47.5 84 41M60 63 72 80M44 63 32 80M39 47.5 20 41" fill="none" stroke="#fff" stroke-width="2.5" />
        </g>
        <circle cx="52" cy="52" r="31" fill="none" stroke="#fff" stroke-width="3" />
        <path d="M43 22H61" stroke="#000" stroke-width="5" stroke-linecap="round" />
      </g>
      <g v-for="i in SHOTS" :key="i" :transform="`translate(${400 - 24 - (SHOTS - i) * 30} 30)`">
        <circle r="11" fill="#000" stroke="#fff" stroke-width="2.5" />
        <circle v-if="results[i - 1] === 'goal'" r="6.5" :fill="ad.sponsor.colors.accent" />
        <path v-else-if="results[i - 1]" d="M-4.5-4.5 4.5 4.5M4.5-4.5-4.5 4.5" stroke="#fff" stroke-width="3" />
      </g>

      <path v-if="!results.length && hint" class="aim" d="M200 384V318M184 336 200 316 216 336" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" />
      <ellipse class="shade" rx="24" ry="6" fill="#000" />
      <g class="ball"><AdBall :r="29" /></g>
      <g class="coin" opacity="0"><circle r="14" :fill="ad.sponsor.colors.accent" stroke="#000" stroke-width="2.5" /><circle r="8.5" fill="none" stroke="#000" stroke-width="1.5" /></g>
      <g transform="translate(200 350)"><text class="call" text-anchor="middle" :textLength="call.length > 5 ? 350 : undefined" lengthAdjust="spacingAndGlyphs">{{ call }}</text></g>
    </svg>

    <div v-show="!finale" class="pen__goal" @click="tapGoal" />
    <button
      v-show="!finale"
      type="button"
      class="pen__ball"
      aria-label="Patear el penal. Flecha izquierda, arriba o derecha para elegir el lado"
      @pointerdown="grab"
      @pointermove="drag"
      @pointerup="release"
      @pointercancel="cancel"
      @keydown="key"
      @click="press"
    />
    <p class="pen__hint" aria-live="polite">{{ hint }}</p>

    <div v-if="finale" class="final" @pointermove="tilt">
      <p class="final__words">{{ goals ? ad.penalty.win : ad.penalty.lose }}</p>
      <div class="card">
        <div class="card__in">
          <svg class="card__flag" viewBox="0 0 317 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
            <path d="M120 200 250 0H317V200Z" :fill="ad.sponsor.colors.base" />
            <g transform="translate(262 128) rotate(14)"><AdBall :r="62" :color="ad.sponsor.colors.accent" :ink="ad.sponsor.colors.base" /></g>
          </svg>
          <span class="card__name">{{ ad.sponsor.name }}</span>
          <span class="card__chip" aria-hidden="true" />
          <span class="card__text">{{ ad.penalty.cardText }}</span>
          <span class="card__glare" aria-hidden="true" />
        </div>
      </div>
      <button type="button" class="final__again final__words" @click="again">Patear otra vez</button>
      <svg class="egg" viewBox="-60 -60 120 120" aria-hidden="true">
        <g class="half--l" clip-path="polygon(0 0, 50% 0, 44% 22%, 56% 40%, 43% 60%, 55% 78%, 50% 100%, 0 100%)"><AdBall :r="52" :color="ad.sponsor.colors.accent" ink="#5c3b00" /></g>
        <g class="half--r" clip-path="polygon(100% 0, 50% 0, 44% 22%, 56% 40%, 43% 60%, 55% 78%, 50% 100%, 100% 100%)"><AdBall :r="52" :color="ad.sponsor.colors.accent" ink="#5c3b00" /></g>
        <path class="crack" d="M0-52-6-29 6-10-7 10 5 29 0 52" pathLength="1" fill="none" stroke="#000" stroke-width="3" />
      </svg>
      <span v-for="i in 12" :key="i" class="bit" aria-hidden="true" :style="{ background: ad.sponsor.colors.accent }" />
    </div>
  </div>
</template>

<style scoped>
.pen { position: absolute; inset: 0; overflow: hidden; user-select: none; -webkit-user-select: none; }
.pen__scene { display: block; width: 100%; height: 100%; }
.pen__led { font: 900 30px var(--font-display); font-stretch: 140%; }
.call { font: 900 112px / 1 var(--font-display); font-stretch: 70%; fill: #fff; stroke: #000; stroke-width: 12px; paint-order: stroke; stroke-linejoin: round; opacity: 0; }
.keeper__sway { animation: sway 1.5s ease-in-out infinite alternate; }
@keyframes sway { from { transform: translateX(-9px); } to { transform: translateX(9px); } }
.aim { animation: aim 1.1s var(--ease-flag) infinite; }
@keyframes aim { 0% { transform: translateY(16px); opacity: 0; } 40%, 70% { opacity: 1; } 100% { transform: translateY(-14px); opacity: 0; } }
.box__fill { transition: transform 0.5s cubic-bezier(0.3, 1.6, 0.5, 1); }
.pen__goal { position: absolute; left: 9%; right: 9%; top: 20%; height: 34%; cursor: crosshair; -webkit-tap-highlight-color: transparent; }
.pen__ball { position: absolute; left: 33%; top: 74%; width: 34%; height: 22%; padding: 0; border: 0; background: none; border-radius: 50%; cursor: grab; touch-action: none; -webkit-tap-highlight-color: transparent; }
.pen__ball:focus-visible { outline: 3px solid #fff; outline-offset: -3px; }
.pen__hint { position: absolute; inset: auto 0 1.4%; margin: 0; text-align: center; font: 700 0.875rem / 1 var(--font-body); color: #fff; pointer-events: none; }

.final { position: absolute; inset: 0; display: grid; grid-template-rows: auto 1fr auto; justify-items: center; align-items: center; padding: 20px 16px 8px; background: #002a1b; touch-action: pan-y; }
.final__words { margin: 0; text-align: center; }
p.final__words { font: 900 clamp(1.25rem, 6.6cqw, 1.75rem) / 1 var(--font-display); font-stretch: 85%; text-wrap: balance; max-width: 15em; }
.final__again { min-height: 44px; padding: 0 18px; border: 0; background: none; color: #fff; font: 700 1rem / 1 var(--font-body); text-decoration: underline; text-underline-offset: 4px; cursor: pointer; }
.card { width: min(86%, 320px); perspective: 900px; }
.card__in {
  --glare: 40%;
  position: relative;
  aspect-ratio: 1.586;
  overflow: hidden;
  border-radius: 14px;
  background: v-bind('ad.sponsor.colors.accent');
  color: #000;
  box-shadow: 0 22px 40px rgb(0 0 0 / 0.55);
  transform-style: preserve-3d;
  animation: float 4s ease-in-out infinite alternate;
}
@keyframes float { from { translate: 0 -4px; } to { translate: 0 5px; } }
.card__name { position: absolute; left: 7%; top: 10%; font: 900 2.25rem / 0.9 var(--font-display); font-stretch: 130%; }
.card__text { position: absolute; left: 7%; bottom: 9%; width: 50%; font: 800 1rem / 1 var(--font-display); font-stretch: 78%; }
.card__chip { position: absolute; left: 7%; top: 46%; width: 15%; aspect-ratio: 1.3; border-radius: 5px; background: linear-gradient(90deg, #0000 46%, #0006 46% 54%, #0000 54%), linear-gradient(#0000 44%, #0006 44% 56%, #0000 56%), #f6f1df; }
.card__flag { position: absolute; inset: 0; width: 100%; height: 100%; }
.card__glare { position: absolute; inset: 0; background: linear-gradient(115deg, transparent calc(var(--glare) - 22%), rgb(255 255 255 / 0.65) var(--glare), transparent calc(var(--glare) + 16%)); }
.egg { position: absolute; left: 50%; top: 50%; width: 56%; margin: -28% 0 0 -28%; overflow: visible; pointer-events: none; }
.crack { stroke-dasharray: 1; stroke-dashoffset: 1; }
.half--l, .half--r { transform-box: fill-box; transform-origin: 50% 50%; }
.bit { position: absolute; left: 50%; top: 50%; width: 18px; height: 18px; margin: -9px; border-radius: 50%; border: 2px solid #000; opacity: 0; pointer-events: none; }
</style>
