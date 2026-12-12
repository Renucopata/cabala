<script setup lang="ts">
import type { Ad, AdPlacement } from '#shared/types/ads'
import { trackAd } from '~/utils/track-ad'

/**
 * The LED board around the pitch. Each sponsor takes the whole board; its line
 * runs across once and the next one comes on. Tapping opens the sponsor's ad.
 */
const props = defineProps<{ ads: Ad[]; placement: AdPlacement }>()
const emit = defineEmits<{ open: [Ad] }>()

const root = ref<HTMLElement | null>(null)
const visible = useInView(root)
/** Counts turns, not sponsors, so a lone sponsor's line also runs again. */
const turn = ref(0)
const ad = computed(() => props.ads[turn.value % props.ads.length]!)
const next = () => { turn.value++ }

// Every sponsor counts as seen the first time its turn is actually on screen.
const counted = new Set<string>()
watch([visible, ad], ([on, a]) => {
  if (!on || counted.has(a.id)) return
  counted.add(a.id)
  trackAd(a.id, props.placement, 'impression')
})

// Without animation the line stands still, so the turns need a clock.
let clock: ReturnType<typeof setInterval> | undefined
onMounted(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) clock = setInterval(() => { if (visible.value) next() }, 6000)
})
onBeforeUnmount(() => clearInterval(clock))

function open() {
  trackAd(ad.value.id, props.placement, 'open')
  emit('open', ad.value)
}
</script>

<template>
  <div ref="root" class="board" :class="{ 'board--off': !visible }">
    <button type="button" class="board__btn" @click="open">
      <span class="visually-hidden">Publicidad de {{ ad.sponsor.name }}: {{ ad.board }}. Ver el anuncio</span>
      <Transition name="led">
        <span :key="turn" class="board__panel" aria-hidden="true" :style="{ background: ad.sponsor.colors.base, color: ad.sponsor.colors.ink }">
          <span class="board__name" :style="{ background: ad.sponsor.colors.accent, color: ad.sponsor.colors.accentInk }">{{ ad.sponsor.name }}</span>
          <span class="board__run"><span class="board__line" :style="{ '--s': `${5 + ad.board.length * 0.11}s` }" @animationend="next">{{ ad.board }}</span></span>
        </span>
      </Transition>
      <span class="board__dots" aria-hidden="true" />
    </button>
    <span class="board__tag" aria-hidden="true">Publicidad</span>
  </div>
</template>

<style scoped>
.board { --h: 40px; position: relative; display: flex; height: var(--h); background: #000; box-shadow: 0 -1px #3a3a3a, 0 1px #3a3a3a; }
.board__btn { position: relative; flex: 1; min-width: 0; padding: 0; border: 0; background: #000; overflow: hidden; cursor: pointer; text-align: left; -webkit-tap-highlight-color: transparent; }
.board__btn:focus-visible { outline: 3px solid #fff; outline-offset: -3px; }
.board__panel { position: absolute; inset: 0; display: flex; font: 900 calc(var(--h) * 0.58) / var(--h) var(--font-display); white-space: nowrap; }
.board__name { padding: 0 0.45em; font-stretch: 110%; }
.board__run { container-type: inline-size; position: relative; flex: 1; overflow: hidden; }
.board__line { position: absolute; left: 0.6em; top: 0; font-stretch: 80%; animation: run var(--s) linear forwards; }
/* Comes in, rests so it can be read, and leaves. */
@keyframes run {
  0% { transform: translateX(100cqw); }
  14% { transform: translateX(0); }
  48% { transform: translateX(0); }
  100% { transform: translateX(calc(-100% - 2em)); }
}
.board--off .board__line { animation-play-state: paused; }
@media (hover: hover) { .board__btn:hover .board__line { animation-play-state: paused; } }
/* The lamps: a black grid with round holes. */
.board__dots {
  position: absolute;
  inset: 0;
  pointer-events: none;
  background: radial-gradient(circle at 50% 50%, transparent 1.15px, rgb(0 0 0 / 0.62) 1.75px) 0 0 / 3px 3px;
}
.board__tag { display: grid; place-items: center; padding: 0 6px; font-size: 0.6875rem; color: #d9d9d9; }
/* The next sponsor comes on in columns, as the real boards do. */
.led-enter-active { z-index: 1; animation: led 0.55s steps(12) both; }
.led-leave-active { transition: opacity 0.55s; }
@keyframes led { from { clip-path: inset(0 100% 0 0); } to { clip-path: inset(0); } }
@media (min-width: 960px) { .board { --h: 46px; } .board__tag { padding: 0 14px; font-size: 0.75rem; } }
@media (prefers-reduced-motion: reduce) {
  .board__line { animation: none; font-stretch: 60%; }
}
</style>
