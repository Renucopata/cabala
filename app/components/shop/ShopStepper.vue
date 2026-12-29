<script setup lang="ts">
import { MAX_QTY } from '~/utils/shop'

defineProps<{ qty: number; name: string }>()
const emit = defineEmits<{ change: [number] }>()
</script>

<template>
  <div class="stepper" role="group" :aria-label="`Cantidad de ${name}`">
    <button type="button" :aria-label="qty === 1 ? `Quitar ${name}` : `Uno menos`" @click="emit('change', -1)">−</button>
    <output aria-live="polite">{{ qty }}</output>
    <button type="button" aria-label="Uno más" :disabled="qty >= MAX_QTY" @click="emit('change', 1)">+</button>
  </div>
</template>

<style scoped>
.stepper { display: grid; grid-template-columns: 46px minmax(28px, 1fr) 46px; align-items: center; height: 46px; border: 2px solid currentColor; }
.stepper button { height: 100%; padding: 0; border: 0; background: none; color: inherit; font: 700 1.5rem / 1 var(--font-body); cursor: pointer; }
.stepper button:hover:not(:disabled) { background: color-mix(in srgb, currentColor 16%, transparent); }
.stepper button:disabled { opacity: 0.3; cursor: default; }
.stepper output { font: 900 1.125rem / 1 var(--font-display); text-align: center; }
</style>
