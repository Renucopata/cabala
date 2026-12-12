<script setup lang="ts">
import gsap from 'gsap'
import type { ScratchAd } from '#shared/types/ads'
import { scratchedRatio } from '~/utils/scratch'

/**
 * A can under a layer of frost (a canvas). Rubbing wipes it; once half is gone
 * the rest lets go. Only the can takes the finger: the page scrolls beside it.
 */
const props = defineProps<{ ad: ScratchAd; active: boolean }>()
const emit = defineEmits<{ interact: []; complete: [] }>()

const ENOUGH = 0.5
const uid = useId()
const root = ref<HTMLElement | null>(null)
const frost = ref<HTMLCanvasElement | null>(null)
const started = ref(false)
const clear = ref(false)
let still = false
let pen: CanvasRenderingContext2D | null = null
let last: { x: number; y: number } | null = null
let travelled = 0
let empty = 0 // share already see-through before anyone rubs
let ctx: gsap.Context | null = null

/** Same numbers every time, so the frost looks drawn and not like noise. */
function* chance(seed = 7) { while (true) { seed = (seed * 16807) % 2147483647; yield seed / 2147483647 } }

function paint() {
  const c = frost.value!
  const dpr = Math.min(devicePixelRatio, 2)
  const w = (c.width = Math.round(c.clientWidth * dpr)), h = (c.height = Math.round(c.clientHeight * dpr))
  if (!w || !h) return
  pen = c.getContext('2d', { willReadFrequently: true })!
  const r = chance(), n = () => r.next().value as number
  pen.globalCompositeOperation = 'source-over'
  const ice = pen.createLinearGradient(0, 0, w, h)
  ice.addColorStop(0, '#ffffff'); ice.addColorStop(0.5, '#cfe3ff'); ice.addColorStop(1, '#f3f9ff')
  // An uneven rounded block of ice, a little wider than the can.
  pen.fillStyle = ice
  pen.beginPath()
  const steps = 64
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * Math.PI * 2
    const sq = (v: number) => Math.sign(v) * Math.abs(v) ** 0.32 // a squarish ellipse
    const k = 0.93 + n() * 0.07
    pen.lineTo(w / 2 + sq(Math.cos(a)) * (w / 2) * k, h / 2 + sq(Math.sin(a)) * (h / 2) * k)
  }
  pen.fill()
  pen.globalCompositeOperation = 'source-atop'
  pen.lineCap = 'round'
  // Frost ferns.
  for (let i = 0; i < 34; i++) {
    const x = n() * w, y = n() * h, a = n() * Math.PI * 2, len = w * (0.12 + n() * 0.2)
    pen.strokeStyle = i % 3 ? 'rgb(255 255 255 / .95)' : 'rgb(116 160 240 / .5)'
    pen.lineWidth = dpr * (1 + n() * 1.6)
    const px = Math.cos(a), py = Math.sin(a)
    pen.beginPath(); pen.moveTo(x, y); pen.lineTo(x + px * len, y + py * len)
    for (let k = 1; k < 7; k++) {
      const t = (k / 7) * len, b = len * 0.34 * (1 - k / 8)
      for (const s of [1, -1]) {
        pen.moveTo(x + px * t, y + py * t)
        pen.lineTo(x + px * t + Math.cos(a + s) * b, y + py * t + Math.sin(a + s) * b)
      }
    }
    pen.stroke()
  }
  pen.globalCompositeOperation = 'destination-out'
  // One streak already wiped, so the eye learns what is underneath.
  pen.lineWidth = w * 0.13
  pen.beginPath(); pen.moveTo(w * 0.3, h * 0.3); pen.quadraticCurveTo(w * 0.5, h * 0.2, w * 0.74, h * 0.24); pen.stroke()
  empty = share()
}

const tiny = import.meta.client ? document.createElement('canvas') : null
function share() {
  if (!tiny || !frost.value) return 0
  tiny.width = 28; tiny.height = 48
  const t = tiny.getContext('2d', { willReadFrequently: true })!
  t.drawImage(frost.value, 0, 0, 28, 48)
  return scratchedRatio(t.getImageData(0, 0, 28, 48).data)
}

function at(e: PointerEvent) {
  const r = frost.value!.getBoundingClientRect(), k = frost.value!.width / r.width
  return { x: (e.clientX - r.left) * k, y: (e.clientY - r.top) * k }
}
function rub(e: PointerEvent) {
  if (!pen || clear.value) return
  // A mouse may rub by just passing over; a finger has to be down, which it always is.
  const p = at(e)
  const from = last ?? p
  last = p
  if (!started.value) { started.value = true; emit('interact') }
  pen.lineWidth = frost.value!.width * 0.24
  pen.beginPath(); pen.moveTo(from.x, from.y); pen.lineTo(p.x + 0.1, p.y); pen.stroke()
  const before = travelled
  travelled += Math.hypot(p.x - from.x, p.y - from.y) / frost.value!.width
  if (Math.floor(before * 5) !== Math.floor(travelled * 5)) {
    chip(e)
    if ((share() - empty) / (1 - empty) > ENOUGH) melt()
  }
}
const lift = () => { last = null }
function down(e: PointerEvent) {
  last = null
  frost.value?.setPointerCapture(e.pointerId)
  rub(e)
}

/** A flake of ice falls from under the finger. */
function chip(e: PointerEvent) {
  if (still || !root.value) return
  const r = root.value.getBoundingClientRect()
  const el = document.createElement('i')
  const s = 5 + Math.random() * 9
  el.style.cssText = `position:absolute;left:${e.clientX - r.left}px;top:${e.clientY - r.top}px;width:${s}px;height:${s}px;background:#eaf3ff;clip-path:polygon(50% 0,100% 40%,75% 100%,10% 80%,0 25%);pointer-events:none`
  root.value.append(el)
  ctx?.add(() => { gsap.to(el, { y: 170 + Math.random() * 90, x: (Math.random() - 0.5) * 90, rotation: 300, opacity: 0, duration: 0.8, ease: 'power1.in', onComplete: () => el.remove() }) })
}

async function melt() {
  if (clear.value) return
  clear.value = true
  emit('interact')
  emit('complete')
  await nextTick()
  if (still || !root.value) return
  ctx?.add(() => {
    const q = gsap.utils.selector(root.value)
    gsap.timeline()
      .fromTo(q('.can'), { rotation: 0 }, { keyframes: { rotation: [0, -5, 6, -4, 3, 0] }, svgOrigin: '200 440', duration: 0.6, ease: 'none' })
      .fromTo(q('.can__shine'), { x: -170 }, { x: 190, duration: 0.7, ease: 'power2.inOut' }, 0.2)
      .fromTo(q('.drop'), { scale: 0 }, { scale: 1, transformOrigin: '50% 0%', duration: 0.3, stagger: 0.04, ease: 'back.out(3)' }, 0.3)
      .fromTo(q('.reveal'), { scaleX: 0 }, { scaleX: 1, duration: 0.35, ease: 'power3.out' }, 0.35)
      .to(q('.drop--run'), { y: 120, duration: 2.6, stagger: 0.5, ease: 'power1.in' }, 0.9)
  })
}

let ro: ResizeObserver | null = null
onMounted(() => {
  still = matchMedia('(prefers-reduced-motion: reduce)').matches
  ctx = gsap.context(() => {}, root.value!)
  // Redrawn if the box changes size, unless the reader has already begun.
  ro = new ResizeObserver(() => { if (!started.value) paint() })
  ro.observe(frost.value!)
})
onBeforeUnmount(() => { ro?.disconnect(); ctx?.revert() })
</script>

<template>
  <div ref="root" class="scr">
    <svg class="scr__scene" viewBox="0 0 400 500" aria-hidden="true">
      <defs>
        <linearGradient :id="`${uid}-metal`" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#6b7280" /><stop offset=".2" stop-color="#fff" /><stop offset=".55" stop-color="#aeb6c4" /><stop offset=".8" stop-color="#f4f6fa" /><stop offset="1" stop-color="#5b6270" /></linearGradient>
        <linearGradient :id="`${uid}-round`" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#000" stop-opacity=".5" /><stop offset=".22" stop-color="#fff" stop-opacity=".35" /><stop offset=".34" stop-color="#fff" stop-opacity="0" /><stop offset=".72" stop-color="#000" stop-opacity="0" /><stop offset="1" stop-color="#000" stop-opacity=".55" /></linearGradient>
        <clipPath :id="`${uid}-body`"><path d="M122 104C122 92 138 82 146 76H254C262 82 278 92 278 104V404C278 416 264 426 256 432H144C136 426 122 416 122 404Z" /></clipPath>
      </defs>
      <!-- The Andes at night, in flat cut-out shapes. -->
      <path d="M0 330 60 262 104 300 178 196 232 262 286 214 350 292 400 250V500H0Z" fill="#1223a8" />
      <path d="M178 196 206 230 190 238 176 226 158 240 150 236Z" fill="#fff" />
      <path d="M0 400 90 350 190 392 300 340 400 384V500H0Z" fill="#0c1777" />
      <g fill="#fff"><circle cx="46" cy="60" r="2.5" /><circle cx="92" cy="130" r="2" /><circle cx="338" cy="52" r="3" /><circle cx="368" cy="148" r="2" /><circle cx="310" cy="112" r="2" /><circle cx="24" cy="190" r="2" /></g>
      <ellipse cx="200" cy="442" rx="104" ry="11" fill="#000" opacity=".45" />

      <g class="can">
        <path d="M146 76 152 62H248L254 76Z" :fill="`url(#${uid}-metal)`" /><ellipse cx="200" cy="62" rx="48" ry="7" fill="#dfe4ec" stroke="#7b8494" stroke-width="2" />
        <path d="M188 60C188 55 212 55 212 60L206 63H194Z" fill="#8b93a3" />
        <path d="M144 432H256L248 443H152Z" :fill="`url(#${uid}-metal)`" />
        <g :clip-path="`url(#${uid}-body)`">
          <rect x="118" y="70" width="164" height="370" :fill="ad.sponsor.colors.accent" />
          <circle cx="200" cy="206" r="52" fill="#ffe100" />
          <path d="M110 300 158 226 180 250 214 186 250 244 266 226 296 274V440H110Z" fill="#fff" />
          <text x="200" y="388" text-anchor="middle" class="can__name" :fill="ad.sponsor.colors.base" textLength="140" lengthAdjust="spacingAndGlyphs">{{ ad.sponsor.name }}</text>
          <text x="200" y="134" text-anchor="middle" class="can__top" textLength="112" lengthAdjust="spacingAndGlyphs">Gaseosa de altura</text>
          <rect x="118" y="70" width="164" height="370" :fill="`url(#${uid}-round)`" />
          <path class="can__shine" d="M190 60H230L190 450H150Z" fill="#fff" opacity=".5" transform="translate(-170 0)" />
        </g>
        <g v-show="clear" fill="#e9f4ff" stroke="#fff" stroke-width="1">
          <path v-for="(p, i) in [[140,150],[166,212],[258,180],[238,250],[150,300],[264,320],[212,344],[180,120],[246,122],[136,236],[224,412],[160,404]]" :key="i" class="drop" :class="{ 'drop--run': i % 4 === 0 }" :d="`M${p[0]} ${p[1]}c5 7 6 10 6 13a6 6 0 0 1-12 0c0-3 1-6 6-13Z`" opacity=".9" />
        </g>
      </g>
    </svg>

    <canvas
      ref="frost"
      class="scr__frost"
      :class="{ 'is-clear': clear }"
      aria-hidden="true"
      @pointerdown="down"
      @pointermove="rub"
      @pointerup="lift"
      @pointercancel="lift"
      @pointerleave="lift"
    />
    <p v-if="!started" class="scr__hint" aria-hidden="true">{{ ad.scratch.hint }}</p>
    <p v-if="clear" class="reveal" role="status">{{ ad.scratch.reveal }}</p>
    <button v-if="!clear" type="button" class="scr__skip" @click="melt">Descongelar</button>
  </div>
</template>

<style scoped>
.scr { position: absolute; inset: 0; overflow: hidden; user-select: none; -webkit-user-select: none; }
.scr__scene { display: block; width: 100%; height: 100%; }
.can__name { font: 900 46px var(--font-display); font-stretch: 100%; }
.can__top { font: 800 14px var(--font-display); font-stretch: 100%; fill: #000; }
.scr__frost { position: absolute; left: 25%; top: 9%; width: 50%; height: 81.5%; touch-action: none; cursor: grab; transition: opacity 0.5s, scale 0.5s; }
.scr__frost.is-clear { opacity: 0; scale: 1.08; pointer-events: none; }
.scr__hint {
  position: absolute;
  left: 50%;
  top: 44%;
  margin: 0;
  translate: -50% 0;
  font: 900 1.5rem / 1 var(--font-display);
  font-stretch: 80%;
  color: #1a2fd6;
  white-space: nowrap;
  pointer-events: none;
  animation: rubme 1.4s ease-in-out infinite alternate;
}
@keyframes rubme { from { translate: -57% 0; rotate: -4deg; } to { translate: -43% 0; rotate: 4deg; } }
.reveal {
  position: absolute;
  inset: auto 0 5%;
  width: fit-content;
  max-width: 94%;
  margin: 0 auto;
  padding: 10px 14px 9px;
  background: #fff;
  color: #000;
  font: 900 clamp(1.125rem, 6cqw, 1.625rem) / 1 var(--font-display);
  font-stretch: 78%;
  text-align: center;
  rotate: -3deg;
}
.scr__skip { position: absolute; right: 0; bottom: 0; min-height: 44px; padding: 0 4px; border: 0; background: none; color: #fff; font: 600 0.8125rem / 1 var(--font-body); text-decoration: underline; text-underline-offset: 3px; cursor: pointer; }
.scr__skip:focus-visible { outline-color: #fff; }
@media (prefers-reduced-motion: reduce) { .scr__hint { animation: none; } }
</style>
