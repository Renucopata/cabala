<script setup lang="ts">
import type { Ad } from '#shared/types/ads'

/** The special sticker: a golden match ticket. Like the stickers, its type is sized in cqw. */
defineProps<{ ad: Ad }>()
</script>

<template>
  <span class="sticker ticket">
    <span class="ticket__card">
      <span class="ticket__stub" :style="{ background: ad.sponsor.colors.base, color: ad.sponsor.colors.ink }">{{ ad.sponsor.name }}</span>
      <span class="ticket__main">
        <span class="ticket__title">{{ ad.title }}</span>
        <span class="ticket__label">Publicidad{{ ad.isExample ? ' · Ejemplo' : '' }}</span>
      </span>
      <span class="ticket__foil" />
    </span>
  </span>
</template>

<style scoped>
.ticket { display: block; width: 100%; aspect-ratio: 4.4; container-type: inline-size; user-select: none; -webkit-user-select: none; }
.ticket__card {
  position: relative;
  display: flex;
  height: 100%;
  padding: 1.4cqw;
  color: #000;
  background: linear-gradient(100deg, #b97d0c, #ffd957 22%, #fff4bf 38%, #f0b323 55%, #ffe27a 74%, #b97d0c);
  /* Bites at the tear line, top and bottom, and a toothed right edge. */
  --bite: radial-gradient(circle 1.7cqw at 30cqw 0, #0000 98%, #000) top / 100% 51% no-repeat, radial-gradient(circle 1.7cqw at 30cqw 100%, #0000 98%, #000) bottom / 100% 51% no-repeat;
  -webkit-mask: var(--bite);
  mask: var(--bite);
}
.ticket__stub {
  display: grid;
  place-items: center;
  width: 28.6cqw;
  font: 900 9.4cqw / 1 var(--font-display);
  font-stretch: 100%;
}
.ticket__main { flex: 1; display: grid; align-content: center; gap: 1.2cqw; padding: 0 2cqw 0 4cqw; border-left: 0.7cqw dotted #0008; }
.ticket__title { font: 900 8.8cqw / 0.86 var(--font-display); font-stretch: 58%; text-wrap: balance; }
.ticket__label { font: 600 4.4cqw / 1 var(--font-body); }
.ticket__foil {
  position: absolute;
  inset: 0;
  background: linear-gradient(115deg, transparent 38%, rgb(255 255 255 / 0.9) 49%, rgb(255 255 255 / 0.2) 54%, transparent 62%);
  background-size: 300% 100%;
  background-position: calc(100% - var(--sheen, 0) * 100%) 0;
  mix-blend-mode: soft-light;
  animation: shine 3.6s var(--ease-flag) infinite;
}
@keyframes shine { 0%, 55% { background-position: 100% 0; } 100% { background-position: 0 0; } }
@media (prefers-reduced-motion: reduce) { .ticket__foil { animation: none; } }
</style>
