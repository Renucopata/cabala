<script setup lang="ts">
import type { EditionSummary } from '#shared/types/edition'
import { editionName, monthYear, years } from '~/utils/editions'

/**
 * The magazines standing on a low shelf, spines out. Slide along them and the
 * one you stop at comes out and turns to show its cover.
 */
const props = defineProps<{ editions: EditionSummary[]; start: string }>()
const emit = defineEmits<{ pick: [EditionSummary]; open: [MouseEvent, EditionSummary, HTMLElement | null] }>()

const stage = ref<HTMLElement | null>(null)
const first = Math.max(0, props.editions.findIndex((e) => e.id === props.start))
const { current, held, covers, ready, goTo, step, wasDrag, setBook, setMark, handlers } = useBookcase(stage, props.editions.length, first)
const marks = years(props.editions)
const photoUrl = usePhotoUrl()

const edition = computed(() => props.editions[current.value]!)
/** The words belong to the magazine in the hand; the number runs along with the finger. */
const shown = ref(props.editions[first]!)
watch(held, (i) => {
  if (i === null) return
  shown.value = props.editions[i]!
  emit('pick', shown.value)
})

const coverOf = (i: number) => stage.value?.querySelector<HTMLElement>(`[data-book="${i}"] .book__cover`) ?? null
function tap(e: MouseEvent) {
  if (wasDrag()) return
  const el = (e.target as HTMLElement).closest<HTMLElement>('[data-book]')
  if (!el) return
  const i = Number(el.dataset.book)
  if (i === held.value) emit('open', e, props.editions[i]!, coverOf(i))
  else goTo(i)
}

const onKey = (e: KeyboardEvent) => {
  if (e.altKey || e.ctrlKey || e.metaKey) return
  const to = { ArrowRight: () => step(1), ArrowLeft: () => step(-1), PageDown: () => step(10), PageUp: () => step(-10), Home: () => goTo(0), End: () => goTo(props.editions.length - 1) }[e.key]
  if (!to) return
  e.preventDefault()
  to()
}
onMounted(() => window.addEventListener('keydown', onKey))
onBeforeUnmount(() => window.removeEventListener('keydown', onKey))
</script>

<template>
  <section
    ref="stage"
    class="case"
    :class="{ 'case--ready': ready, 'case--holding': held !== null }"
    aria-label="Estante de ediciones"
    data-lenis-prevent
    v-bind="handlers"
    @click="tap"
    @dragstart.prevent
  >
    <div class="case__glow" :style="{ backgroundColor: edition.spine }" aria-hidden="true" />

    <div class="case__scene" aria-hidden="true">
      <div class="case__board" />
      <div v-for="(e, i) in editions" :key="e.id" :ref="(el) => setBook(i, el)" class="book" :data-book="i" :style="{ '--c': e.spine, color: e.ink }">
        <div class="book__spine">
          <b>{{ e.number ?? '★' }}</b>
          <span>{{ e.title }}</span>
          <i />
        </div>
        <div class="book__cover"><img v-if="covers.has(i)" :src="photoUrl(e.cover.url, 640)" alt="" draggable="false"></div>
        <div class="book__back" />
        <div class="book__top" />
      </div>
      <div class="case__edge">
        <span v-for="(m, k) in marks" :key="m.year" :ref="(el) => setMark(k, m.index, el)" class="case__year">{{ m.year }}</span>
      </div>
    </div>

    <!-- Before the bookcase starts (and without JavaScript) the cover is simply there. -->
    <img v-if="!ready" class="case__still" :src="photoUrl(shown.cover.url, 640)" :alt="shown.cover.alt" width="640" height="934">

    <div class="case__info">
      <p class="case__num" aria-hidden="true">{{ edition.number ?? 'Guía' }}</p>
      <div class="case__words" aria-live="polite">
        <p class="case__date">{{ editionName(shown) }} · {{ monthYear(shown) }}</p>
        <h2>{{ shown.title }}</h2>
        <NuxtLink :to="`/ediciones/${shown.id}`" class="case__go" @click.stop="emit('open', $event, shown, held === null ? null : coverOf(held))">Abrir la edición</NuxtLink>
      </div>
    </div>

    <button type="button" class="case__step case__step--back" aria-label="Edición más nueva" :disabled="current === 0" @click.stop="step(-1)"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M13 3 6 10l7 7" /></svg></button>
    <button type="button" class="case__step case__step--on" aria-label="Edición más antigua" :disabled="current === editions.length - 1" @click.stop="step(1)"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="m7 3 7 7-7 7" /></svg></button>
  </section>
</template>

<style scoped>
.case {
  --cover: calc(var(--held) * 640 / 934);
  position: relative;
  height: 100%;
  min-height: 430px;
  overflow: hidden;
  perspective: 1500px;
  perspective-origin: 50% 42%;
  touch-action: pan-y pinch-zoom;
  cursor: grab;
  user-select: none;
  -webkit-user-select: none;
  -webkit-tap-highlight-color: transparent;
}
.case:active { cursor: grabbing; }
/* The wall takes some of the cover's colour, like light bouncing off it. */
.case__glow {
  position: absolute;
  inset: -10% -10% 0;
  opacity: 0.62;
  transition: background-color 0.7s linear;
  mask-image: radial-gradient(52% 62% at 50% 44%, #000, transparent);
  -webkit-mask-image: radial-gradient(52% 62% at 50% 44%, #000, transparent);
  pointer-events: none;
}
.case__scene { position: absolute; inset: 0; transform-style: preserve-3d; }
.case__board {
  position: absolute;
  left: -20%;
  right: -20%;
  bottom: calc(var(--board, 60px) - 90px);
  height: 180px;
  background: linear-gradient(#050807, #4b5851);
  transform: rotateX(90deg);
}
.case__edge {
  position: absolute;
  left: -10%;
  right: -10%;
  bottom: calc(var(--board, 60px) - 34px);
  height: 34px;
  overflow: hidden;
  background: linear-gradient(var(--c-red) 3px, #fff 0 6px, var(--c-green) 0 9px, #131313 0);
  transform: translateZ(90px);
  transform-origin: 50% 100%;
}
/* The years take their places once the bookcase starts. */
.case:not(.case--ready) .case__year { visibility: hidden; }
.case__year { position: absolute; left: 50%; top: 14px; font: 800 0.8125rem / 1 var(--font-display); font-stretch: 110%; color: #fff; }

.book {
  position: absolute;
  left: 50%;
  bottom: var(--board, 60px);
  width: var(--spine, 44px);
  height: var(--held);
  margin-left: calc(var(--spine, 44px) / -2);
  transform-style: preserve-3d;
  transform-origin: 50% 100%;
  visibility: hidden;
}
.book > div { position: absolute; backface-visibility: hidden; -webkit-backface-visibility: hidden; }
.book__spine {
  inset: 0;
  display: grid;
  grid-template-rows: auto minmax(0, 1fr) auto;
  justify-items: center;
  gap: 10px;
  padding: 12px 0 0;
  background: linear-gradient(90deg, rgb(0 0 0 / 0.42), rgb(255 255 255 / 0.22) 22%, transparent 48%, rgb(0 0 0 / 0.36)) var(--c);
  transform: translateZ(calc(var(--cover) / 2));
  cursor: pointer;
}
.book__spine b { font: 900 31px / 1 var(--font-display); font-stretch: 50%; }
.book__spine span { overflow: hidden; max-height: 100%; font: 700 17px / 1 var(--font-body); white-space: nowrap; text-overflow: ellipsis; writing-mode: vertical-rl; }
.book__spine i { width: 100%; height: 26px; background: linear-gradient(var(--c-red) 33.3%, #fff 0 66.6%, var(--c-green) 0); }
.book__cover, .book__back { left: 50%; top: 0; width: var(--cover); height: 100%; margin-left: calc(var(--cover) / -2); background: var(--c); }
.book__cover { transform: rotateY(90deg) translateZ(calc(var(--spine, 44px) / 2)); box-shadow: inset 0 0 0 1px #ffffff40; cursor: pointer; }
.book__cover img { width: 100%; height: 100%; object-fit: cover; pointer-events: none; }
/* The fold beside the spine, and the light on the paper. */
.book__cover::after { content: ''; position: absolute; inset: 0; background: linear-gradient(90deg, rgb(255 255 255 / 0.3), rgb(0 0 0 / 0.34) 2.5%, transparent 7%), linear-gradient(118deg, transparent 55%, rgb(255 255 255 / 0.13)); box-shadow: inset 0 0 0 1px #ffffff30; }
.book__back { transform: rotateY(-90deg) translateZ(calc(var(--spine, 44px) / 2)); filter: brightness(0.5); }
.book__top { left: 0; top: calc(var(--cover) / -2); width: 100%; height: var(--cover); background: repeating-linear-gradient(90deg, #f2f0ea 0 2px, #bdbab0 2px 3px); box-shadow: inset 4px 0 var(--c), inset -4px 0 var(--c); transform: rotateX(90deg); }

.case__still { position: absolute; left: 50%; top: 6px; width: auto; height: min(47%, 82vw); translate: -50% 0; }
.case__info { position: absolute; inset: auto 16px calc(var(--stood, 104px) + var(--board, 54px) + 10px); height: 98px; text-align: center; pointer-events: none; }
.case__num { display: none; }
.case__words { display: grid; justify-items: center; align-content: end; gap: 5px; height: 100%; opacity: 0; translate: 0 8px; transition: opacity 0.16s, translate 0.16s; }
.case--holding .case__words, .case:not(.case--ready) .case__words { opacity: 1; translate: 0; transition: opacity 0.4s 0.35s, translate 0.5s 0.35s cubic-bezier(0.2, 0.9, 0.3, 1); }
.case--holding .case__go { pointer-events: auto; }
.case__date { margin: 0; font-size: 0.8125rem; line-height: 1; }
.case__words h2 {
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  overflow: hidden;
  max-width: 34ch;
  margin: 0;
  font: 900 1.0625rem / 1.2 var(--font-display);
  font-stretch: 84%;
  text-wrap: balance;
}
.case__go { padding: 10px 16px 9px; background: #fff; color: #000; font: 800 0.9375rem / 1 var(--font-display); font-stretch: 105%; text-decoration: none; }
.case__go:hover { background: var(--c-red); color: #fff; }

.case__step {
  position: absolute;
  top: calc((100% - var(--stood, 104px) - var(--board, 54px) - 110px) / 2);
  display: grid;
  place-items: center;
  width: 48px;
  height: 56px;
  margin-top: -28px;
  padding: 0;
  border: 0;
  background: none;
  color: #fff;
  cursor: pointer;
}
.case__step--back { left: 6px; }
.case__step--on { right: 6px; }
.case__step:disabled { opacity: 0.25; cursor: default; }
.case__step svg { width: 26px; height: 26px; fill: none; stroke: currentColor; stroke-width: 3.2; }
.case__step:not(:disabled):hover { background: #fff; color: #000; }

@media (min-width: 860px) {
  .case__info {
    inset: 0 5vw calc(var(--stood, 200px) + var(--board, 64px)) calc(50% + 24px);
    display: grid;
    align-content: center;
    gap: 14px;
    height: auto;
    text-align: left;
  }
  .case__num { display: block; margin: 0; font: 900 clamp(7rem, 26svh, 17rem) / 0.76 var(--font-display); font-stretch: 58%; letter-spacing: -0.02em; font-variant-numeric: tabular-nums; }
  .case__words { justify-items: start; align-content: start; gap: 12px; height: auto; min-height: 176px; }
  .case__date { font-size: 1rem; }
  .case__words h2 { max-width: 22ch; font-size: clamp(1.4rem, 2.3vw, 2.2rem); -webkit-line-clamp: 3; }
  .case__go { padding: 15px 22px 14px; font-size: 1.0625rem; }
  .case__still { left: 28%; height: 60%; top: 5%; }
  .case__step { top: calc((100% - var(--stood, 200px) - var(--board, 64px)) / 2); width: 56px; height: 72px; }
  .case__step--back { left: 2vw; }
  .case__step--on { right: 2vw; }
}
</style>
