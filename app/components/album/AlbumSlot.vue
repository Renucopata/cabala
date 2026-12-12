<script setup lang="ts">
import type { ArticleSummary } from '#shared/types/content'
import { stickerTilt } from '~/utils/album'

/** A numbered space on the page: dotted while empty, a link to the article once its sticker is stuck. */
defineProps<{ article: ArticleSummary; number: number; placed: boolean; target: boolean }>()
const emit = defineEmits<{ open: [MouseEvent]; nudge: [] }>()
</script>

<template>
  <li class="slot" :class="{ 'slot--target': target }" :data-slot="article.slug" :style="{ '--tilt': `${stickerTilt(number)}deg` }">
    <div class="slot__empty" :aria-hidden="placed" @click="emit('nudge')">
      <span class="slot__num" aria-hidden="true">{{ number }}</span>
      <span class="slot__section">{{ article.section.name }}</span>
    </div>
    <a v-if="placed" class="slot__sticker" :href="`/articulos/${article.slug}`" draggable="false" @click="emit('open', $event)">
      <span class="visually-hidden">Leer: {{ article.title }}</span>
      <AlbumSticker :article="article" :number="number" aria-hidden="true" />
    </a>
  </li>
</template>

<style scoped>
.slot { position: relative; aspect-ratio: 3 / 4; container-type: inline-size; list-style: none; }
.slot__empty {
  position: absolute;
  inset: 0;
  display: grid;
  align-content: center;
  justify-items: center;
  gap: 3cqw;
  border: max(2px, 1.6cqw) dotted #0009;
  border-radius: 3cqw;
  background: rgb(255 255 255 / 0.88);
  color: #000;
  text-align: center;
  transition: background 0.2s, border-color 0.2s, scale 0.25s var(--ease-flag);
}
.slot__num { font: 900 58cqw / 0.8 var(--font-display); font-stretch: 100%; color: #00000021; transition: color 0.2s; }
.slot__section { font: 800 8cqw / 1.1 var(--font-display); font-stretch: 100%; padding: 0 4cqw; }
.slot--target .slot__empty { border-color: var(--c-red); background: #fff; scale: 1.04; }
.slot--target .slot__num { color: var(--c-red); }
.slot__sticker {
  position: relative;
  display: block;
  color: inherit;
  text-decoration: none;
  rotate: var(--tilt);
  border-radius: 3cqw;
  box-shadow: 0 1px 2px rgb(0 0 0 / 0.45), 0 3px 8px rgb(0 0 0 / 0.18);
  -webkit-tap-highlight-color: transparent;
}
.slot__sticker:focus-visible { outline-color: var(--c-red); }
@media (hover: hover) {
  .slot__sticker :deep(.sticker__foil) { transition: background-position 0.7s; }
  .slot__sticker:hover { --sheen: 1; }
}
</style>
