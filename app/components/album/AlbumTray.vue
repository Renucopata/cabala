<script setup lang="ts">
import type { ArticleSummary } from '#shared/types/content'

export type TrayItem = { article: ArticleSummary; number: number; onPage: boolean; onSpread: boolean }

/** Loose stickers for the visible page. Scrolls sideways; pulling one upward lifts it. */
defineProps<{ items: TrayItem[]; dragging: string | null; hint: boolean; nudged: string | null }>()
const emit = defineEmits<{ grab: [PointerEvent, ArticleSummary]; tap: [MouseEvent, ArticleSummary] }>()
</script>

<template>
  <section class="tray" aria-label="Figuritas por pegar">
    <p class="tray__hint" :class="{ 'is-on': hint && items.length }">Arrastra la figurita a su lugar</p>
    <ul class="tray__list" data-lenis-prevent>
      <li
        v-for="it in items"
        :key="it.article.slug"
        class="tray__item"
        :class="{ 'is-page': it.onPage, 'is-spread': it.onSpread, 'is-lifted': dragging === it.article.slug, 'is-nudged': nudged === it.article.slug }"
      >
        <a
          :href="`/articulos/${it.article.slug}`"
          draggable="false"
          :data-sticker="it.article.slug"
          @pointerdown="emit('grab', $event, it.article)"
          @click="emit('tap', $event, it.article)"
          @dragstart.prevent
        >
          <span class="visually-hidden">Pegar y leer: {{ it.article.title }}</span>
          <AlbumSticker :article="it.article" :number="it.number" aria-hidden="true" />
        </a>
      </li>
    </ul>
    <slot />
  </section>
</template>

<style scoped>
.tray { position: relative; z-index: 3; height: var(--tray-h); }
.tray__hint {
  margin: 0;
  height: 26px;
  font: 800 0.875rem / 26px var(--font-display);
  font-stretch: 110%;
  text-align: center;
  opacity: 0;
  transition: opacity 0.3s;
}
.tray__hint.is-on { opacity: 1; }
.tray__list {
  display: flex;
  gap: 12px;
  margin: -14px 0 0; /* headroom, so a nudged sticker is not cut off */
  padding: 24px 16px 18px;
  list-style: none;
  overflow-x: auto;
  overflow-y: hidden;
  overscroll-behavior-x: contain;
  scrollbar-width: none;
}
.tray__list::-webkit-scrollbar { display: none; }
/* Auto margins centre a short row without cutting off a long one. */
.tray__list::before, .tray__list::after { content: ''; margin: auto; }
.tray__item { display: none; flex: none; width: calc((var(--tray-h) - 56px) * 0.75); }
.tray__item.is-page { display: block; }
.tray__item a {
  display: block;
  color: inherit;
  text-decoration: none;
  touch-action: pan-x; /* sideways scrolls the tray, upward is ours */
  cursor: grab;
  border-radius: 4px;
  box-shadow: 0 6px 14px rgb(0 0 0 / 0.6);
  transition: translate 0.2s var(--ease-flag);
  -webkit-touch-callout: none;
  -webkit-tap-highlight-color: transparent;
}
.tray__item:nth-child(odd) a { rotate: -2deg; }
.tray__item:nth-child(even) a { rotate: 1.6deg; }
.tray__item.is-lifted a { opacity: 0; }
.tray__item.is-nudged a { animation: nudge 0.9s var(--ease-flag) 2; }
@keyframes nudge { 40% { translate: 0 -16px; } 70% { translate: 0 2px; } }
@media (hover: hover) { .tray__item a:hover { translate: 0 -8px; } }
@media (min-width: 960px) {
  .tray__item.is-page { display: none; }
  .tray__item.is-spread { display: block; }
  .tray__list { gap: 18px; }
}
</style>
