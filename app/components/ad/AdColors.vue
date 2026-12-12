<script setup lang="ts">
import gsap from 'gsap'
import type { ColorsAd } from '#shared/types/ads'

/** Tap a colour: it spreads over the boot, which then kicks a ball of that colour. */
const props = defineProps<{ ad: ColorsAd; active: boolean }>()
const emit = defineEmits<{ interact: []; complete: [] }>()

const UPPER = 'M66 222C62 206 74 198 90 205 110 214 134 212 152 200 162 193 173 197 178 208 190 232 224 248 270 262 322 278 372 292 388 320 394 334 382 342 362 342H98C76 342 62 332 62 314 62 288 74 256 66 222Z'
const uid = useId()
const root = ref<HTMLElement | null>(null)
const swatches = computed(() => props.ad.colors.swatches)
const picked = ref<number | null>(null)
const under = ref(swatches.value[0]!.value)
const over = ref(under.value)
const ballColor = ref('#ffffff')
let still = false
let tl: gsap.core.Timeline | null = null
let ctx: gsap.Context | null = null

function pick(i: number) {
  const color = swatches.value[i]!.value
  emit('interact')
  // Finish whatever was going on, so quick taps never leave half a colour behind.
  tl?.progress(1)
  picked.value = i
  over.value = color
  const settle = () => { under.value = color }
  if (still) { ballColor.value = color; settle(); emit('complete'); return }
  ctx?.add(() => {
    const q = gsap.utils.selector(root.value)
    tl = gsap.timeline()
      .fromTo(q('.wipe'), { attr: { r: 0 } }, { attr: { r: 330 }, duration: 0.5, ease: 'power2.in', onComplete: settle }, 0)
      // Back, through the ball, and home.
      .to(q('.boot'), { rotation: 22, x: 6, y: -84, svgOrigin: '120 205', duration: 0.3, ease: 'power2.out' }, 0.35)
      .to(q('.boot'), { rotation: -24, x: 14, y: -8, duration: 0.15, ease: 'power3.in' }, 0.68)
      .add(() => { ballColor.value = color }, 0.78)
      .fromTo(q('.bolt'), { scale: 0.3, opacity: 1, rotation: 0 }, { scale: 1.25, opacity: 0, rotation: 8, transformOrigin: '50% 50%', duration: 0.45, ease: 'power2.out', immediateRender: false }, 0.78)
      .to(q('.ball'), { x: 190, y: -330, rotation: 500, duration: 0.5, ease: 'power1.out' }, 0.78)
      .to(q('.boot'), { rotation: 0, x: 0, y: 0, duration: 0.6, ease: 'elastic.out(1, 0.5)' }, 0.9)
      .set(q('.ball'), { x: 0, y: -440, rotation: 0 }, 1.35)
      .to(q('.ball'), { y: 0, duration: 0.8, ease: 'bounce.out' }, 1.35)
      .add(() => emit('complete'), 1.3)
  })
}

onMounted(() => {
  still = matchMedia('(prefers-reduced-motion: reduce)').matches
  ctx = gsap.context(() => {}, root.value!)
})
onBeforeUnmount(() => ctx?.revert())
</script>

<template>
  <div ref="root" class="col">
    <svg class="col__scene" viewBox="0 0 400 500" aria-hidden="true">
      <defs>
        <clipPath :id="`${uid}-wipe`"><circle class="wipe" cx="210" cy="280" r="0" /></clipPath>
        <clipPath :id="`${uid}-upper`"><path :d="UPPER" /></clipPath>
      </defs>
      <text class="col__word" x="200" y="372" text-anchor="middle" textLength="400" lengthAdjust="spacingAndGlyphs">{{ ad.sponsor.name.toUpperCase() }}</text>
      <path d="M0 384H400" stroke="#000" stroke-width="5" />

      <g transform="translate(-46 70) scale(.9)">
        <path class="bolt" d="M372 236 470 196 424 258 486 262 380 338 410 284 352 280Z" fill="#000" opacity="0" />
        <g class="boot">
          <!-- Sole and studs -->
          <path d="M92 342 88 362H108L112 342ZM132 342 130 362H150L152 342ZM252 342 254 362H274L274 342ZM292 342 296 362H316L314 342ZM336 342 342 362H360L360 340Z" fill="#000" />
          <path d="M60 322C60 338 72 350 92 350H364C384 350 394 340 390 324L360 336H98Z" fill="#000" />
          <path :d="UPPER" :fill="under" stroke="#000" stroke-width="7" stroke-linejoin="round" />
          <g :clip-path="`url(#${uid}-upper)`">
            <rect :clip-path="`url(#${uid}-wipe)`" x="60" y="140" width="320" height="214" :fill="over" />
            <!-- Volume: toe, heel and the light on the instep -->
            <path d="M62 236C104 262 92 314 136 346H50V226Z" fill="#000" opacity=".2" />
            <path d="M110 346C220 332 320 334 396 304V350H110Z" fill="#000" opacity=".18" />
            <path d="M184 212C200 236 238 250 286 264 330 277 366 290 380 310 350 292 306 286 262 273 214 259 186 240 176 218Z" fill="#fff" opacity=".45" />
            <path d="M56 222C92 238 140 234 182 206V188H56Z" fill="#000" opacity=".85" />
            <!-- The sponsor's bolt -->
            <path d="M132 238 226 272 196 280 262 326 148 302 184 290 108 272Z" fill="#000" /><path d="M142 247 208 271 180 281 236 317 160 299 200 289 124 269Z" :fill="ad.sponsor.colors.base" />
          </g>
          <path d="M186 236 202 214M207 248 222 227M230 257 244 237M253 265 266 246" stroke="#000" stroke-width="12" stroke-linecap="round" /><path d="M186 236 202 214M207 248 222 227M230 257 244 237M253 265 266 246" stroke="#fff" stroke-width="6" stroke-linecap="round" />
        </g>
      </g>
      <g transform="translate(352 349)"><g class="ball"><AdBall :r="33" :color="ballColor" /></g></g>
    </svg>
    <fieldset class="col__picks">
      <legend class="visually-hidden">{{ ad.colors.hint }}</legend>
      <button v-for="(s, i) in swatches" :key="s.name" type="button" :aria-pressed="picked === i" :aria-label="s.name" :style="{ '--c': s.value }" @click="pick(i)" />
    </fieldset>
  </div>
</template>

<style scoped>
.col { position: absolute; inset: 0; overflow: hidden; }
.col__scene { display: block; width: 100%; height: 100%; }
/* The name as tall as the panel, printed tone on tone. */
.col__word { font: 900 190px var(--font-display); font-stretch: 60%; fill: #fff3a0; transform: scaleY(2.5); transform-origin: 0 372px; }
.col__picks { position: absolute; inset: auto 0 2%; display: flex; justify-content: center; gap: clamp(8px, 3.4cqw, 16px); margin: 0; padding: 0; border: 0; min-width: 0; }
.col__picks button {
  width: 48px;
  height: 48px;
  padding: 0;
  border: 4px solid #000;
  border-radius: 50%;
  background: var(--c);
  cursor: pointer;
  transition: scale 0.2s, box-shadow 0.2s;
  -webkit-tap-highlight-color: transparent;
}
.col__picks button:hover { scale: 1.08; }
.col__picks button[aria-pressed='true'] { box-shadow: 0 0 0 4px #ffe100, 0 0 0 8px #000; }
.col__picks button:focus-visible { outline: 3px solid #000; outline-offset: 5px; }
</style>
