<script setup lang="ts">
import gsap from 'gsap'
import type { EditionSummary } from '#shared/types/edition'
import { editionName, monthYear, PER_SHELF, shortMonth, yearOf, years } from '~/utils/editions'

/**
 * The trophy shelf: twelve editions at a time, each on its own plinth under a
 * floodlight. Turning the page changes the trophies; the shelf itself stays.
 */
const props = defineProps<{ editions: EditionSummary[]; page: number; pages: number }>()
const emit = defineEmits<{ open: [MouseEvent, EditionSummary] }>()

const root = ref<HTMLElement | null>(null)
const grid = ref<HTMLElement | null>(null)
/** The page on the shelf. Trails `page` while the old trophies leave. */
const shown = ref(props.page)
const onPage = (page: number) => props.editions.slice((page - 1) * PER_SHELF, page * PER_SHELF)
const items = computed(() => onPage(shown.value))
/**
 * The last boards may not be full. Each empty space says at which widths (3, 4 or
 * 6 columns) it is still needed to finish a board; whole empty boards are not shown.
 */
const blanks = computed(() => {
  const n = items.value.length
  return Array.from({ length: PER_SHELF - n }, (_, k) => [3, 4, 6].filter((cols) => n + k < Math.ceil(n / cols) * cols).map((cols) => `fill-${cols}`))
})

const link = (page: number) => ({ path: '/ediciones', query: page > 1 ? { pagina: page } : {} })
const chips = computed(() => years(props.editions).map((y) => ({ year: y.year, page: Math.floor(y.index / PER_SHELF) + 1 })))
const here = computed(() => new Set(onPage(props.page).map(yearOf)))
const range = computed(() => {
  const n = onPage(props.page).flatMap((e) => e.number ?? [])
  return n.length > 1 ? `Ediciones ${n[0]} a ${n.at(-1)}` : `Edición ${n[0] ?? ''}`
})

const trophies = () => [...(grid.value?.querySelectorAll<HTMLElement>('.trophy') ?? [])]
let turn = 0
watch(() => props.page, async (next, prev) => {
  const mine = ++turn
  const from = next > prev ? 'start' : 'end'
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
    shown.value = next
  } else {
    await gsap.to(trophies(), { y: -22, opacity: 0, duration: 0.2, ease: 'power2.in', stagger: { amount: 0.14, from } })
    if (mine !== turn) return
    shown.value = next
    await nextTick()
    const now = trophies()
    gsap.set(now, { y: -46, opacity: 0 })
    // Let the covers arrive, but never hold the shelf empty for long.
    await Promise.race([
      Promise.all(now.map((t) => t.querySelector('img')?.decode().catch(() => {}))),
      new Promise((r) => setTimeout(r, 700)),
    ])
    if (mine !== turn) return
    gsap.to(now, { y: 0, duration: 0.55, ease: 'bounce.out', stagger: { amount: 0.3, from } })
    gsap.to(now, { opacity: 1, duration: 0.15, stagger: { amount: 0.3, from }, clearProps: 'opacity' })
  }
  if (root.value && root.value.getBoundingClientRect().top < 0) root.value.scrollIntoView({ behavior: 'smooth' })
})
</script>

<template>
  <section ref="root" class="shelf" aria-label="Repisa de ediciones">
    <ol ref="grid" class="shelf__grid">
      <li v-for="(e, i) in items" :key="e.id" class="slot">
        <NuxtLink :to="`/ediciones/${e.id}`" class="trophy" @click="emit('open', $event, e)">
          <span class="visually-hidden">{{ editionName(e) }}, {{ monthYear(e) }}: {{ e.title }}</span>
          <span class="trophy__cover" aria-hidden="true">
            <NuxtImg :src="e.cover.url" alt="" width="180" height="263" densities="x1 x2" format="webp" :loading="i < 6 ? 'eager' : 'lazy'" draggable="false" />
          </span>
          <span class="trophy__base" aria-hidden="true">
            <span class="trophy__plate"><b>{{ e.number ?? 'Guía' }}</b><small>{{ shortMonth(e) }}</small></span>
          </span>
        </NuxtLink>
      </li>
      <li v-for="(fill, k) in blanks" :key="`blank-${k}`" class="slot slot--blank" :class="fill" aria-hidden="true" />
    </ol>

    <nav class="turn" aria-label="Páginas de la repisa">
      <NuxtLink v-if="page > 1" :to="link(page - 1)" class="turn__arrow" aria-label="Ediciones más nuevas"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M13 3 6 10l7 7" /></svg></NuxtLink>
      <span v-else class="turn__arrow turn__arrow--off" />
      <p class="turn__where" aria-live="polite"><b>{{ range }}</b><span>Repisa {{ page }} de {{ pages }}</span></p>
      <NuxtLink v-if="page < pages" :to="link(page + 1)" class="turn__arrow" aria-label="Ediciones más antiguas"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="m7 3 7 7-7 7" /></svg></NuxtLink>
      <span v-else class="turn__arrow turn__arrow--off" />
    </nav>
    <ul class="years" aria-label="Ir a un año">
      <li v-for="c in chips" :key="c.year"><NuxtLink :to="link(c.page)" :class="{ on: here.has(c.year) }">{{ c.year }}</NuxtLink></li>
    </ul>
  </section>
</template>

<style scoped>
.shelf {
  --cols: 3;
  --cover: min(25vw, 150px);
  --plinth: 40px;
  --head: 26px;
  scroll-margin-top: 12px;
  overflow-x: clip;
}
.shelf__grid {
  display: grid;
  grid-template-columns: repeat(var(--cols), minmax(0, 1fr));
  margin: 0;
  padding: 0;
  list-style: none;
}
/* Each space carries its piece of board, so the shelf runs on whatever the columns are. */
.slot {
  position: relative;
  display: grid;
  justify-items: center;
  align-content: end;
  height: calc(var(--cover) * 1.46 + var(--plinth) + var(--head) + 22px);
  padding-bottom: 22px;
  /* A floodlight over each trophy. */
  background: radial-gradient(50% 92% at 50% -4%, rgb(226 255 240 / 0.4), rgb(226 255 240 / 0.1) 55%, transparent 100%);
}
.slot::before {
  /* The top of the board, seen from slightly above. */
  content: '';
  position: absolute;
  inset: auto -0.5px 9px;
  height: 17px;
  background: linear-gradient(#0f1512, #46524b);
}
.slot::after {
  /* Its front edge: the fans' flag. */
  content: '';
  position: absolute;
  inset: auto -0.5px 0;
  height: 9px;
  background: linear-gradient(var(--c-red) 33.3%, #fff 0 66.6%, var(--c-green) 0);
  box-shadow: 0 10px 18px #000;
}
.slot--blank { display: none; }
@media (max-width: 619.98px) { .fill-3 { display: grid; } }
@media (min-width: 620px) and (max-width: 999.98px) { .fill-4 { display: grid; } }
@media (min-width: 1000px) { .fill-6 { display: grid; } }
.trophy {
  position: relative;
  z-index: 1;
  display: grid;
  justify-items: center;
  text-decoration: none;
  -webkit-tap-highlight-color: transparent;
}
.trophy__cover {
  position: relative;
  display: block;
  width: var(--cover);
  aspect-ratio: 640 / 934;
  overflow: hidden;
  background: #111;
  /* The light catches the edges, so black covers still stand out. */
  box-shadow: 0 0 0 1px #ffffff40, 0 8px 16px rgb(0 0 0 / 0.7);
  transform-origin: 50% 100%;
  transition: transform 0.35s cubic-bezier(0.2, 0.9, 0.3, 1.3);
}
.trophy__cover img { width: 100%; height: 100%; object-fit: cover; }
.trophy__cover::after {
  content: '';
  position: absolute;
  inset: 0;
  background: linear-gradient(115deg, transparent 38%, rgb(255 255 255 / 0.5) 50%, transparent 62%) 130% 0 / 300% 100% no-repeat;
}
.trophy__base {
  display: grid;
  place-items: center;
  width: calc(var(--cover) * 1.12);
  height: var(--plinth);
  background: linear-gradient(rgb(255 255 255 / 0.28) 2px, transparent 0), linear-gradient(90deg, #1c1c1c, #757575 20%, #3a3a3a 58%, #161616);
  clip-path: polygon(7% 0, 93% 0, 93% 16%, 100% 16%, 100% 100%, 0 100%, 0 16%, 7% 16%);
}
.trophy__plate {
  display: flex;
  align-items: baseline;
  justify-content: center;
  gap: 4px;
  width: 88%;
  margin-top: 5px;
  padding: 4px 0 3px;
  background: linear-gradient(100deg, #b8861b, #ffe08a 42%, #d9a531 70%, #9c6f10);
  color: #000;
  line-height: 1;
  white-space: nowrap;
}
.trophy__plate b { font: 900 1rem / 1 var(--font-display); font-stretch: 70%; }
.trophy__plate small { font: 700 0.625rem / 1 var(--font-body); }
@media (hover: hover) {
  .trophy:hover .trophy__cover { transform: translateY(-10px) scale(1.05) rotate(-1deg); }
  .trophy:hover .trophy__cover::after { background-position: -30% 0; transition: background-position 0.7s; }
}
.trophy:focus-visible { outline-color: #fff; }

.turn { display: flex; align-items: center; justify-content: center; gap: 10px; padding: 22px 16px 6px; }
.turn__arrow { display: grid; place-items: center; width: 52px; height: 48px; border: 2px solid #fff; }
.turn__arrow:hover { background: #fff; color: #000; }
.turn__arrow--off { visibility: hidden; }
.turn__arrow svg { width: 20px; height: 20px; fill: none; stroke: currentColor; stroke-width: 3.5; }
.turn__where { display: grid; gap: 5px; min-width: 13.5rem; margin: 0; text-align: center; line-height: 1; }
.turn__where b { font: 800 1.0625rem / 1 var(--font-display); font-stretch: 105%; }
.turn__where span { font-size: var(--step--1); color: var(--c-ink-soft); }
.years { display: flex; flex-wrap: wrap; justify-content: center; gap: 0 2px; margin: 0; padding: 4px 12px 28px; list-style: none; }
.years a { display: block; padding: 13px 9px; font: 700 0.9375rem / 1 var(--font-display); font-stretch: 85%; color: var(--c-ink-soft); text-decoration: none; }
.years a:hover { color: #fff; text-decoration: underline; }
.years a.on { color: #fff; box-shadow: inset 0 -3px var(--c-red); }

@media (min-width: 620px) { .shelf { --cols: 4; --cover: min(17vw, 170px); --plinth: 46px; } .trophy__plate b { font-size: 1.25rem; } .trophy__plate small { font-size: 0.75rem; } }
/* Wide screens show both boards at once, so the covers follow the height too. */
@media (min-width: 1000px) { .shelf { --cols: 6; --cover: clamp(112px, min(11.5vw, (50svh - 226px) * 0.685), 230px); } }
</style>
