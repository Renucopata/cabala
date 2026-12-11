<script setup lang="ts">
import type { ArticleSummary } from '#shared/types/content'
import { PER_PAGE } from '~/utils/album'

const props = defineProps<{
  articles: ArticleSummary[]
  index: number
  issue: number
  placed: string[]
  dragging: string | null
}>()
const emit = defineEmits<{ open: [MouseEvent, ArticleSummary]; nudge: [string] }>()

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
    <ol class="page__slots">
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
</style>
