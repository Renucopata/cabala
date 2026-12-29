<script setup lang="ts">
import type { StickerCrop } from '#shared/types/content'

/** Pick the part of the photo the sticker shows: tap the spot, then zoom. */
const crop = defineModel<StickerCrop>({ required: true })
defineProps<{ photo: string }>()
const $img = useImage()
function aim(e: PointerEvent) {
  const r = (e.currentTarget as HTMLElement).getBoundingClientRect()
  const round = (v: number) => Math.round(Math.min(1, Math.max(0, v)) * 100) / 100
  crop.value = { ...crop.value, x: round((e.clientX - r.left) / r.width), y: round((e.clientY - r.top) / r.height) }
}
</script>

<template>
  <div class="crop">
    <div class="crop__photo" @pointerdown="aim">
      <img v-if="photo" :src="/^(blob|data):/.test(photo) ? photo : $img(photo, { width: 520, format: 'webp', quality: 72 })" alt="Toca el punto que debe mostrar la figurita" draggable="false">
      <span class="crop__dot" :style="{ left: `${crop.x * 100}%`, top: `${crop.y * 100}%` }" aria-hidden="true" />
    </div>
    <label class="crop__zoom">
      <span>Acercar</span>
      <input v-model.number="crop.zoom" type="range" min="1" max="3" step="0.05">
      <output>{{ crop.zoom.toFixed(1) }}×</output>
    </label>
  </div>
</template>

<style scoped>
.crop__photo { position: relative; overflow: hidden; border-radius: 6px; cursor: crosshair; touch-action: none; }
.crop__photo img { display: block; width: 100%; user-select: none; }
.crop__dot { position: absolute; width: 22px; height: 22px; margin: -11px; border: 3px solid #fff; border-radius: 50%; box-shadow: 0 0 0 2px #000, 0 0 0 999px rgb(0 0 0 / 0.18); pointer-events: none; }
.crop__zoom { display: flex; align-items: center; gap: 10px; margin-top: 10px; font-weight: 700; }
.crop__zoom input { flex: 1; accent-color: #0a653a; }
.crop__zoom output { width: 3.2em; text-align: right; font-variant-numeric: tabular-nums; }
</style>
