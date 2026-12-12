<script setup lang="ts">
import type { Ad } from '#shared/types/ads'
import type { ArticleSummary } from '#shared/types/content'

export type TrayItem = { article: ArticleSummary; number: number; onPage: boolean; onSpread: boolean }

/** Loose stickers for the visible page. Scrolls sideways; pulling one upward lifts it. */
const props = defineProps<{
  items: TrayItem[]
  dragging: string | null
  nudged: string | null
  /** The sponsor's golden ticket while it is loose. */
  ticket?: { ad: Ad; onPage: boolean; onSpread: boolean } | null
}>()
const emit = defineEmits<{ grab: [PointerEvent, ArticleSummary]; tap: [MouseEvent, ArticleSummary]; grabTicket: [PointerEvent]; tapTicket: [MouseEvent] }>()

/** The ticket comes after the second loose sticker of its page. */
const before = computed(() => props.items.slice(0, 2))
const after = computed(() => props.items.slice(2))
</script>

<template>
  <section class="tray" aria-label="Figuritas por pegar">
    <div class="tray__bar"><slot name="bar" /></div>
    <ul class="tray__list" data-lenis-prevent>
      <template v-for="(group, g) in [before, after]" :key="g">
        <li
          v-for="it in group"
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
        <li v-if="ticket && g === 0" key="ticket" class="tray__item tray__item--ticket" :class="{ 'is-page': ticket.onPage, 'is-spread': ticket.onSpread, 'is-lifted': dragging === ticket.ad.id, 'is-nudged': nudged === ticket.ad.id }">
          <button type="button" :data-sticker="ticket.ad.id" @pointerdown="emit('grabTicket', $event)" @click="emit('tapTicket', $event)">
            <span class="visually-hidden">Publicidad de {{ ticket.ad.sponsor.name }}: {{ ticket.ad.title }}</span>
            <AdTicket :ad="ticket.ad" aria-hidden="true" />
          </button>
        </li>
      </template>
    </ul>
    <slot />
  </section>
</template>

<style scoped>
.tray { position: relative; z-index: 3; height: var(--tray-h); }
.tray__bar {
  position: relative;
  z-index: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  height: 30px;
  font: 800 0.875rem / 1 var(--font-display);
  font-stretch: 110%;
  white-space: nowrap;
  pointer-events: none;
}
/* Narrower type, so the hint still fits a 360px phone between the arrows. */
.tray__bar:has(button) { font-stretch: 78%; }
.tray__bar :deep(button) {
  display: grid;
  place-items: center;
  width: 48px;
  height: 44px;
  padding: 0;
  border: 0;
  background: none;
  color: #fff;
  cursor: pointer;
  pointer-events: auto;
}
.tray__bar :deep(button:disabled) { opacity: 0.3; cursor: default; }
.tray__bar :deep(svg) { width: 20px; height: 20px; fill: none; stroke: currentColor; stroke-width: 3.5; }
.tray__list {
  display: flex;
  gap: 12px;
  margin: -14px 0 0; /* headroom, so a nudged sticker is not cut off */
  padding: 22px 16px 18px;
  list-style: none;
  overflow-x: auto;
  overflow-y: hidden;
  overscroll-behavior-x: contain;
  scrollbar-width: none;
}
.tray__list::-webkit-scrollbar { display: none; }
/* Auto margins centre a short row without cutting off a long one. */
.tray__list::before, .tray__list::after { content: ''; margin: auto; }
.tray__item { display: none; flex: none; width: calc((var(--tray-h) - 58px) * 0.75); }
.tray__item.is-page { display: block; }
.tray__item a, .tray__item button {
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
.tray__item--ticket { align-self: center; width: calc((var(--tray-h) - 58px) * 2); }
.tray__item--ticket button { width: 100%; padding: 0; border: 0; background: none; rotate: -4deg; box-shadow: none; filter: drop-shadow(0 6px 8px rgb(0 0 0 / 0.6)); }
.tray__item.is-lifted :is(a, button) { opacity: 0; }
.tray__item.is-nudged :is(a, button) { animation: nudge 0.9s var(--ease-flag) 2; }
@keyframes nudge { 40% { translate: 0 -16px; } 70% { translate: 0 2px; } }
@media (hover: hover) { .tray__item :is(a, button):hover { translate: 0 -8px; } }
@media (min-width: 960px) {
  .tray__item.is-page { display: none; }
  .tray__item.is-spread { display: block; }
  .tray__list { gap: 18px; }
}
</style>
