<script setup lang="ts">
import type { ArticleSummary } from '#shared/types/content'
import { cropStyle, stickerTitle } from '~/utils/album'

/**
 * One sticker. All its type is sized in cqw (its own width), so it looks the
 * same in the tray, under the finger and stuck on the page.
 */
const props = defineProps<{ article: ArticleSummary; number: number }>()

const title = computed(() => stickerTitle(props.article))
const image = computed(() => props.article.sticker?.image ?? props.article.hero)
// Enough room for the longest word, or half the title on each of two lines.
const chars = computed(() => {
  const longest = Math.max(...title.value.split(/\s+/).map((w) => w.length))
  return Math.max(longest, Math.ceil(title.value.length / 2) + 2)
})
</script>

<template>
  <span class="sticker" :data-accent="article.layout.accent">
    <span class="sticker__card">
      <span class="sticker__photo">
        <!-- A photo just chosen in the panel is still on the editor's device. -->
        <img v-if="/^(blob|data):/.test(image.url)" :src="image.url" alt="" draggable="false" :style="cropStyle(article.sticker?.crop)">
        <NuxtImg v-else :src="image.url" alt="" width="320" height="427" densities="x1 x2" format="webp" draggable="false" :style="cropStyle(article.sticker?.crop)" />
      </span>
      <span class="sticker__plate">
        <span class="sticker__num">{{ number }}</span>
        <span class="sticker__words">
          <span class="sticker__section">{{ article.section.name }}</span>
          <span class="sticker__title" :style="{ '--chars': chars }">{{ title }}</span>
        </span>
      </span>
      <span class="sticker__foil" />
    </span>
  </span>
</template>

<style scoped>
.sticker { display: block; width: 100%; aspect-ratio: 3 / 4; container-type: inline-size; user-select: none; -webkit-user-select: none; }
.sticker__card {
  position: relative;
  display: grid;
  grid-template-rows: 1fr auto;
  height: 100%;
  padding: 4.5cqw;
  background: #fff;
  border-radius: 3cqw;
  overflow: hidden;
}
.sticker__photo { position: relative; display: block; overflow: hidden; background: #111; min-height: 0; }
.sticker__photo img { position: absolute; max-width: none; object-fit: cover; pointer-events: none; }
.sticker__plate {
  display: grid;
  grid-template-columns: auto 1fr;
  align-items: center;
  gap: 4cqw;
  height: 27cqw;
  padding: 0 4cqw;
  background: var(--plate, var(--c-red));
  color: #fff;
}
[data-accent='green'] { --plate: var(--c-green); }
[data-accent='white'] { --plate: #000; }
.sticker__num { font: 900 19cqw / 1 var(--font-display); font-stretch: 60%; }
.sticker__words { display: grid; gap: 1cqw; min-width: 0; }
.sticker__section { font: 600 5cqw / 1.1 var(--font-body); white-space: nowrap; }
.sticker__title {
  font-family: var(--font-display);
  font-weight: 900;
  font-stretch: 62%;
  font-size: min(10.5cqw, calc(70cqw / (var(--chars) * 0.56)));
  line-height: 0.92;
  text-transform: uppercase;
  text-wrap: balance;
}
/* Foil: a band of light that slides as the sticker is moved (--sheen, 0 to 1). */
.sticker__foil {
  position: absolute;
  inset: 0;
  pointer-events: none;
  background: linear-gradient(115deg, transparent 32%, rgb(255 255 255 / 0.55) 46%, rgb(160 255 215 / 0.35) 51%, rgb(255 170 180 / 0.35) 55%, transparent 68%);
  background-size: 300% 100%;
  background-position: calc(100% - var(--sheen, 0) * 100%) 0;
  mix-blend-mode: screen;
}
</style>
