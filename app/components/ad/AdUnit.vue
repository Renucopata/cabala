<script setup lang="ts">
import type { Ad, AdPlacement } from '#shared/types/ads'
import { trackAd } from '~/utils/track-ad'

/**
 * One interactive ad. The label, the words and the button are plain HTML from the
 * server; the game is loaded when the ad comes near the screen, into a box that
 * already has its size, and stands still while it is out of sight.
 */
const props = defineProps<{ ad: Ad; placement: AdPlacement }>()

const games = {
  penalty: defineAsyncComponent(() => import('./AdPenalty.vue')),
  scratch: defineAsyncComponent(() => import('./AdScratch.vue')),
  colors: defineAsyncComponent(() => import('./AdColors.vue')),
}

const root = ref<HTMLElement | null>(null)
const visible = useInView(root)
const seen = useInView(root, { threshold: 0.5 })
const close = useInView(root, { margin: '600px 0px' })
const near = ref(false)
const done = ref(false)
const note = ref(false)
let touched = false

watch(close, (v) => { if (v) near.value = true })
watch(seen, (v) => { if (v) trackAd(props.ad.id, props.placement, 'impression') }, { once: true })
function interact() {
  if (touched) return
  touched = true
  trackAd(props.ad.id, props.placement, 'interact')
}
function complete() {
  if (!done.value) trackAd(props.ad.id, props.placement, 'complete')
  done.value = true
}
function click() {
  trackAd(props.ad.id, props.placement, 'click')
  if (!props.ad.cta.url) note.value = true
}

const vars = computed(() => {
  const c = props.ad.sponsor.colors
  return { '--ad-base': c.base, '--ad-ink': c.ink, '--ad-accent': c.accent, '--ad-accent-ink': c.accentInk }
})
</script>

<template>
  <aside ref="root" class="ad" :class="{ 'ad--still': !visible }" :style="vars" :aria-label="`Publicidad de ${ad.sponsor.name}`">
    <div class="ad__in">
      <div class="ad__top">
        <img v-if="ad.sponsor.logo" class="ad__logo" :src="ad.sponsor.logo.url" :alt="ad.sponsor.logo.alt">
        <p v-else class="ad__name">{{ ad.sponsor.name }}</p>
        <p class="ad__label">Publicidad{{ ad.isExample ? ' · Ejemplo' : '' }}</p>
      </div>
      <div class="ad__copy">
        <p class="ad__title">{{ ad.title }}</p>
        <p class="ad__text">{{ ad.text }}</p>
      </div>
      <div class="ad__stage">
        <component :is="games[ad.template]" v-if="near" :ad="(ad as any)" :active="visible" @interact="interact" @complete="complete" />
      </div>
      <div class="ad__foot">
        <a v-if="ad.cta.url" class="ad__cta" :class="{ 'ad__cta--go': done }" :href="ad.cta.url" target="_blank" rel="noopener noreferrer sponsored" @click="click">
          {{ ad.cta.label }}<span class="visually-hidden"> (se abre en otra pestaña)</span>
        </a>
        <button v-else type="button" class="ad__cta" :class="{ 'ad__cta--go': done }" @click="click">{{ ad.cta.label }}</button>
        <p class="ad__note" aria-live="polite"><template v-if="note">Esta marca es un ejemplo. Aquí se abriría la página del anunciante.</template></p>
      </div>
    </div>
  </aside>
</template>

<style scoped>
.ad {
  container-type: inline-size;
  background: var(--ad-base);
  color: var(--ad-ink);
  line-height: 1.35;
}
.ad--still :deep(*) { animation-play-state: paused !important; }
.ad__in { display: grid; grid-template-columns: minmax(0, 1fr); padding: 14px 16px 18px; }
.ad p { margin: 0; }
.ad__top { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
.ad__name { font: 900 1.375rem / 1 var(--font-display); font-stretch: 130%; }
.ad__logo { height: 26px; width: auto; }
.ad__label { font-size: 0.75rem; }
.ad__copy { margin-top: 16px; }
.ad__title { font: 900 clamp(1.875rem, 11.5cqw, 3.25rem) / 0.9 var(--font-display); font-stretch: 72%; text-wrap: balance; }
.ad__text { margin-top: 8px; font-size: 1rem; }
.ad .ad__text { margin-top: 8px; }
.ad__stage { position: relative; width: min(100%, var(--ad-stage, 420px)); aspect-ratio: 4 / 5; margin: 14px auto 0; }
.ad__foot { margin-top: 14px; }
.ad__cta {
  display: block;
  width: 100%;
  padding: 16px 18px 15px;
  border: 0;
  border-radius: 0;
  background: var(--ad-accent);
  color: var(--ad-accent-ink);
  font: 900 1.125rem / 1 var(--font-display);
  font-stretch: 112%;
  text-align: center;
  text-decoration: none;
  cursor: pointer;
}
.ad__cta:hover { box-shadow: inset 0 0 0 3px var(--ad-accent-ink); }
.ad__cta:focus-visible { outline-color: var(--ad-ink); }
.ad__cta--go { animation: go 0.5s var(--ease-flag) 2; }
@keyframes go { 50% { scale: 1.035; } }
.ad .ad__note:not(:empty) { margin-top: 10px; font-size: 0.875rem; }

/* Wide enough: the words beside the game. */
@container (min-width: 560px) {
  .ad__in { grid-template: auto 1fr auto / minmax(0, 1fr) minmax(0, 1.15fr); column-gap: 28px; padding: 24px; }
  .ad__top { grid-area: 1 / 1; flex-direction: column; align-items: flex-start; }
  .ad__copy { grid-area: 2 / 1; align-self: center; }
  .ad__foot { grid-area: 3 / 1; }
  .ad__stage { grid-area: 1 / 2 / 4 / 3; margin: 0; width: 100%; }
  .ad__title { font-size: clamp(2.5rem, 9cqw, 4rem); }
}
</style>
