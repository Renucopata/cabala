<script setup lang="ts">
import type { Ad } from '#shared/types/ads'
import type { ArticleSummary } from '#shared/types/content'
import { PER_PAGE } from '~/utils/album'

const props = defineProps<{
  articles: ArticleSummary[]
  index: number
  issue: number
  placed: string[]
  dragging: string | null
  /** The sponsor's golden space, if this page has one. */
  gold?: { ad: Ad; placed: boolean } | null
}>()
const emit = defineEmits<{ open: [MouseEvent, ArticleSummary]; nudge: [string]; gold: [] }>()

const first = computed(() => props.index * PER_PAGE + 1)
const stuck = computed(() => props.articles.filter((a) => props.placed.includes(a.slug)).length)
</script>

<template>
  <section class="page" :aria-label="`Página ${index + 1} del álbum`">
    <div class="page__flag" aria-hidden="true"><i /><i /><i /></div>
    <header class="page__head">
      <span>Edición {{ issue }}</span>
      <span>{{ stuck }} de {{ articles.length }}</span>
    </header>
    <ol class="page__slots" :class="{ 'page__slots--gold': gold }">
      <AlbumSlot
        v-for="(a, i) in articles"
        :key="a.slug"
        :article="a"
        :number="first + i"
        :placed="placed.includes(a.slug)"
        :target="dragging === a.slug"
        @open="emit('open', $event, a)"
        @nudge="emit('nudge', a.slug)"
      />
      <li v-if="gold" class="gold" :class="{ 'gold--target': dragging === gold.ad.id }" :data-slot="gold.ad.id" style="--tilt: -1deg">
        <button type="button" class="gold__btn" @click="emit('gold')">
          <span class="visually-hidden">Publicidad de {{ gold.ad.sponsor.name }}: {{ gold.ad.title }}</span>
          <AdTicket v-if="gold.placed" :ad="gold.ad" class="gold__ticket" aria-hidden="true" />
          <span v-else class="gold__empty" aria-hidden="true">Entrada dorada</span>
        </button>
      </li>
    </ol>
  </section>
</template>

<style scoped>
.page {
  --gap: clamp(8px, 2vw, 22px);
  --head: 30px;
  container-type: size;
  position: relative;
  overflow: hidden;
  color: #000;
  background: radial-gradient(circle at 1px 1px, #0000001f 1px, transparent 1.3px) 0 0 / 7px 7px, #f3f4f1;
}
/* The fans' flag, printed across the page behind the spaces. */
.page__flag { position: absolute; left: -10%; right: -10%; top: 34%; height: 34%; display: grid; grid-template-rows: repeat(3, 1fr); transform: skewY(-19deg); }
.page__flag i:nth-child(1) { background: var(--c-red); }
.page__flag i:nth-child(2) { background: #fff; }
.page__flag i:nth-child(3) { background: var(--c-green); }
.page__head {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: var(--head);
  padding: 4px 14px 0;
  font: 800 0.8125rem / 1 var(--font-display);
  font-stretch: 115%;
}
.page__slots {
  /* The biggest 3:4 spaces that fit two by two. */
  --slot: min((100cqw - 3 * var(--gap)) / 2, (100cqh - var(--head) - 2.6 * var(--gap)) / 2 * 0.75);
  position: relative;
  display: grid;
  grid-template-columns: repeat(2, var(--slot));
  justify-content: center;
  align-content: center;
  gap: var(--gap);
  height: calc(100cqh - var(--head));
  margin: 0;
  padding: 0 0 4px;
}
/* With a sponsor, its golden ticket lies between the two rows. */
.page__slots--gold { --gap: clamp(8px, 2vw, 13px); --slot: min((100cqw - 3 * var(--gap)) / 2, (100cqh - var(--head) - 3.9 * var(--gap)) / 3.122); }
.gold { grid-area: 2 / 1 / 3 / -1; container-type: inline-size; aspect-ratio: 4.4; list-style: none; }
.gold__btn { display: block; width: 100%; height: 100%; padding: 0; border: 0; background: none; color: inherit; cursor: pointer; touch-action: manipulation; -webkit-tap-highlight-color: transparent; }
.gold__btn:focus-visible { outline-color: var(--c-red); }
.gold__empty {
  display: grid;
  place-items: center;
  height: 100%;
  border: max(2px, 0.9cqw) dotted #8a5f00;
  border-radius: 1.4cqw;
  background: #ffe9a3;
  font: 800 6.4cqw / 1 var(--font-display);
  font-stretch: 110%;
  transition: scale 0.25s var(--ease-flag), background 0.2s;
}
.gold--target .gold__empty { background: #ffd23f; scale: 1.03; }
.gold__ticket { rotate: var(--tilt); filter: drop-shadow(0 2px 3px rgb(0 0 0 / 0.45)); }
</style>
