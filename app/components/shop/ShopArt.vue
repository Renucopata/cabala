<script setup lang="ts">
import { BALL_BOX, BALL_PATH } from '~/brand/logo-paths'
import type { ProductArt } from '#shared/types/shop'

/** Drawings that stand in for the products until there are photos. */
const props = defineProps<{ art: ProductArt; /** Colour chosen, where the drawing can show it. */ tint?: string }>()
const ball = `${BALL_BOX.minX} ${BALL_BOX.minY} ${BALL_BOX.maxX - BALL_BOX.minX} ${BALL_BOX.maxY - BALL_BOX.minY}`
const caps: Record<string, string> = { Negro: '#161616', Verde: '#0a653a', Rojo: '#c81f27' }
const cap = computed(() => caps[props.tint ?? 'Negro'] ?? caps.Negro!)
const uid = useId()
const url = (name: string) => `url(#${uid}-${name})`
const photoUrl = usePhotoUrl()
</script>

<template>
  <svg viewBox="0 0 300 300" class="art" aria-hidden="true">
    <defs>
      <linearGradient :id="`${uid}-shade`" x1="0" x2="1"><stop offset="0" stop-color="#000" stop-opacity=".45" /><stop offset=".3" stop-color="#fff" stop-opacity=".12" /><stop offset=".7" stop-color="#000" stop-opacity="0" /><stop offset="1" stop-color="#000" stop-opacity=".4" /></linearGradient>
      <clipPath :id="`${uid}-shirt`"><path d="M108 46c10 17 74 17 84 0l33 11 47 52-37 33-19-19v131q-66 9-132 0V123l-19 19-37-33 47-52z" /></clipPath>
      <clipPath :id="`${uid}-torso`"><path d="M84 0h132v300H84z" /></clipPath>
      <clipPath :id="`${uid}-mug`"><path d="M62 82h140v142q0 22-22 22H84q-22 0-22-22z" /></clipPath>
      <clipPath :id="`${uid}-pack`"><path d="M84 44h132v212H84z" /></clipPath>
    </defs>

    <g v-if="art === 'shirt'">
      <ellipse cx="150" cy="268" rx="82" ry="7" fill="#000" opacity=".18" />
      <g :clip-path="url('shirt')">
        <path d="M0 0h300v300H0z" fill="#141414" />
        <g :clip-path="url('torso')"><g transform="rotate(-16 150 170)"><path d="M0 138h300v19H0z" fill="#e3262e" /><path d="M0 157h300v19H0z" fill="#fff" /><path d="M0 176h300v19H0z" fill="#0a653a" /></g></g>
        <path d="M84 120c6 40 4 90 0 140M216 120c-6 40-4 90 0 140M130 210c10 14 8 34 4 50" fill="none" stroke="#000" stroke-width="7" opacity=".35" />
        <path d="M0 0h300v300H0z" :fill="url('shade')" opacity=".55" />
      </g>
      <path d="M108 46c10 17 74 17 84 0l-9-3c-12 11-54 11-66 0z" fill="#2c2c2c" />
      <svg x="172" y="86" width="22" height="22" :viewBox="ball"><path :d="BALL_PATH" fill="#fff" fill-rule="evenodd" /></svg>
    </g>

    <!-- Folded in two over itself: the back half behind, the front one with the name. -->
    <g v-else-if="art === 'scarf'">
      <ellipse cx="150" cy="252" rx="112" ry="7" fill="#000" opacity=".14" />
      <g v-for="half in [{ at: 'translate(34 20) rotate(9 150 120)', front: false }, { at: 'translate(0 34) rotate(-7 150 150)', front: true }]" :key="half.at" :transform="half.at">
        <path v-for="n in 12" :key="n" :d="`M${half.front ? 26 : 262} ${94 + n * 7}h${half.front ? -17 : 17}`" :stroke="n < 5 ? '#e3262e' : n < 9 ? '#c9c9c4' : '#0a653a'" stroke-width="4" stroke-linecap="round" />
        <path d="M26 96h236v29H26z" fill="#e3262e" /><path d="M26 125h236v30H26z" fill="#fff" /><path d="M26 155h236v29H26z" fill="#0a653a" />
        <path v-for="n in 58" :key="`k${n}`" :d="`M${26 + n * 4} 96v88`" stroke="#000" stroke-width="1" opacity=".1" />
        <path d="M26 96h236v88H26z" :fill="half.front ? url('shade') : '#000'" :opacity="half.front ? 0.4 : 0.3" />
        <text v-if="half.front" x="144" y="150.5" text-anchor="middle" textLength="186" lengthAdjust="spacingAndGlyphs" class="art__word">CÁBALA</text>
      </g>
    </g>

    <g v-else-if="art === 'cap'">
      <ellipse cx="156" cy="222" rx="116" ry="8" fill="#000" opacity=".18" />
      <path d="M60 184c0-76 42-116 98-116s98 40 98 112c-60-14-130-14-196 4z" :fill="cap" />
      <path d="M158 68c-28 22-40 62-42 106M158 68c30 20 46 58 50 104" fill="none" stroke="#000" stroke-width="2.5" stroke-dasharray="5 4" opacity=".5" />
      <path d="M60 184c0-76 42-116 98-116s98 40 98 112c-60-14-130-14-196 4z" :fill="url('shade')" opacity=".8" />
      <path d="M60 184c66-18 136-18 196-4 6 8 4 16-2 20-74-8-150-4-222 18-16-4-10-24 28-34z" :fill="cap" />
      <path d="M60 184c66-18 136-18 196-4 6 8 4 16-2 20-74-8-150-4-222 18-16-4-10-24 28-34z" fill="#000" opacity=".28" />
      <circle cx="158" cy="68" r="6" :fill="cap" stroke="#000" stroke-opacity=".4" />
      <svg x="132" y="98" width="56" height="56" :viewBox="ball"><path :d="BALL_PATH" fill="#fff" fill-rule="evenodd" /></svg>
    </g>

    <g v-else-if="art === 'mug'">
      <ellipse cx="146" cy="250" rx="100" ry="8" fill="#000" opacity=".18" />
      <path d="M198 112h22q34 0 34 38t-34 40h-22" fill="none" stroke="#fff" stroke-width="18" /><path d="M198 112h22q34 0 34 38t-34 40h-22" fill="none" stroke="#000" stroke-width="18" opacity=".12" />
      <g :clip-path="url('mug')">
        <path d="M0 0h300v300H0z" fill="#fff" />
        <g transform="rotate(-12 130 200)"><path d="M0 186h300v14H0z" fill="#e3262e" /><path d="M0 214h300v60H0z" fill="#0a653a" /></g>
        <path d="M62 82h140v170H62z" :fill="url('shade')" opacity=".45" />
      </g>
      <ellipse cx="132" cy="82" rx="70" ry="11" fill="#e2e2e0" /><ellipse cx="132" cy="83" rx="61" ry="7.5" fill="#3a2114" />
      <svg x="102" y="108" width="62" height="62" :viewBox="ball"><path :d="BALL_PATH" fill="#000" fill-rule="evenodd" /></svg>
    </g>

    <g v-else-if="art === 'poster'">
      <path d="M74 26h162v240H74z" fill="#000" opacity=".22" transform="translate(5 7)" />
      <path d="M69 24h162v240H69z" fill="#161616" /><path d="M75 30h150v228H75z" fill="#fff" />
      <image :href="photoUrl('/covers/100.webp', 640)" x="81" y="36" width="138" height="201.4" preserveAspectRatio="xMidYMid slice" />
      <text x="150" y="252" text-anchor="middle" class="art__foot">Edición aniversario</text>
      <path d="M69 24h70L69 190z" fill="#fff" opacity=".14" />
    </g>

    <g v-else>
      <g transform="rotate(7 150 150)">
        <path d="M88 50h132v212H88z" fill="#000" opacity=".22" transform="translate(4 6)" />
        <g :clip-path="url('pack')">
          <path d="M84 44h132v212H84z" fill="#0d0d0d" />
          <g transform="rotate(-19 150 176)"><path d="M40 146h220v26H40z" fill="#e3262e" /><path d="M40 172h220v26H40z" fill="#fff" /><path d="M40 198h220v26H40z" fill="#0a653a" /></g>
          <path d="M84 44h132v212H84z" :fill="url('shade')" opacity=".7" />
          <path d="M84 44h132v13H84zM84 243h132v13H84z" fill="#d9d9d4" />
          <path v-for="n in 21" :key="n" :d="`M${84 + n * 6} 44v13M${84 + n * 6} 243v13`" stroke="#000" stroke-width="1.4" opacity=".3" />
        </g>
        <svg x="121" y="72" width="58" height="58" :viewBox="ball"><path :d="BALL_PATH" fill="#fff" fill-rule="evenodd" /></svg>
        <text x="96" y="236" class="art__pack">5 figuritas</text>
      </g>
    </g>
  </svg>
</template>

<style scoped>
.art { display: block; width: 100%; height: 100%; }
.art__word { font: 900 30px / 1 var(--font-display); font-stretch: 130%; fill: #000; }
.art__foot { font: 800 9px / 1 var(--font-display); font-stretch: 120%; fill: #000; }
.art__pack { font: 800 15px / 1 var(--font-display); fill: #fff; }
</style>
