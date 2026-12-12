<script setup lang="ts">
import type { Ad, AdPlacement } from '#shared/types/ads'

/** A sponsor's full ad over the page. Opened only by the reader; closes with the button, Escape, a tap outside or a swipe down on its top. */
const props = defineProps<{ ad: Ad | null; placement: AdPlacement }>()
const emit = defineEmits<{ close: [] }>()

const dialog = ref<HTMLDialogElement | null>(null)
const pull = ref(0)
let startY: number | null = null

watch(() => props.ad, async (ad) => {
  await nextTick()
  pull.value = 0
  if (ad && !dialog.value?.open) dialog.value?.showModal()
  else if (!ad && dialog.value?.open) dialog.value.close()
})

function down(e: PointerEvent) {
  if ((e.target as HTMLElement).closest('button')) return
  startY = e.clientY
  ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
}
const move = (e: PointerEvent) => { if (startY !== null) pull.value = Math.max(0, e.clientY - startY) }
function up() {
  if (startY === null) return
  startY = null
  if (pull.value > 80) dialog.value?.close()
  else pull.value = 0
}
</script>

<template>
  <dialog
    ref="dialog"
    class="sheet"
    :class="{ 'sheet--held': pull > 0 }"
    :style="{ translate: `0 ${pull}px` }"
    :aria-label="ad ? `Publicidad de ${ad.sponsor.name}` : undefined"
    data-lenis-prevent
    @close="emit('close')"
    @click.self="dialog?.close()"
  >
    <div v-if="ad" class="sheet__in">
      <div class="sheet__top" @pointerdown="down" @pointermove="move" @pointerup="up" @pointercancel="up">
        <span class="sheet__grip" aria-hidden="true" />
        <button type="button" class="sheet__close" @click="dialog?.close()">Cerrar</button>
      </div>
      <AdUnit :key="ad.id" :ad="ad" :placement="placement" class="sheet__ad" />
    </div>
  </dialog>
</template>

<style scoped>
.sheet {
  position: fixed;
  inset: auto 0 0;
  width: min(100%, 460px);
  max-width: none;
  max-height: 96svh;
  margin: 0 auto;
  padding: 0;
  border: 0;
  background: #000;
  color: #fff;
  overflow: hidden auto;
  overscroll-behavior: contain;
}
.sheet[open] { animation: rise 0.42s cubic-bezier(0.2, 0.9, 0.25, 1); }
.sheet:not(.sheet--held) { transition: translate 0.25s var(--ease-flag); }
.sheet::backdrop { background: rgb(0 0 0 / 0.72); }
@keyframes rise { from { transform: translateY(60%); opacity: 0; } }
.sheet__top { position: relative; display: flex; justify-content: flex-end; height: 44px; touch-action: none; cursor: grab; }
.sheet__grip { position: absolute; left: 50%; top: 10px; width: 44px; height: 4px; margin-left: -22px; background: #ffffff8c; border-radius: 2px; }
.sheet__close { min-width: 88px; padding: 0 16px; border: 0; background: none; color: #fff; font: 800 1rem / 1 var(--font-display); font-stretch: 110%; cursor: pointer; }
.sheet__close:focus-visible { outline-offset: -4px; outline-color: #fff; }
/* The whole ad fits a small phone without scrolling. */
.sheet__ad { --ad-stage: min(420px, (96svh - 44px - 218px) * 0.8); }
@media (min-width: 720px) and (min-height: 560px) {
  .sheet { inset: 0; width: min(92vw, 820px); height: fit-content; margin: auto; }
  .sheet__grip { display: none; }
  .sheet__top { cursor: default; }
}
</style>

<style>
/* The page behind stays put on touch screens while an ad is open. */
@media (hover: none) { html:has(dialog.sheet[open]) { overflow: hidden; } }
</style>
