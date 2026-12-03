<script setup lang="ts">
/** The Tribuna signature: the red/white/green bottom edge of a fans' flag. */
withDefaults(defineProps<{ skew?: number; thickness?: string }>(), { skew: -3, thickness: 'clamp(18px, 3vw, 30px)' })
</script>

<template>
  <div class="stripe" :style="{ '--skew': `${skew}deg`, '--t': thickness }" aria-hidden="true">
    <span class="red" /><span class="white" /><span class="green" />
  </div>
</template>

<style scoped>
.stripe {
  display: grid;
  grid-template-rows: repeat(3, 1fr);
  height: var(--t);
  transform: skewY(var(--skew));
  transform-origin: left;
}
.red { background: var(--c-red); }
.white { background: var(--c-white); }
.green { background: var(--c-green); }
</style>
