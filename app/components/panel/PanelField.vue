<script setup lang="ts">
/** A labelled field with an optional hint and character count. */
defineProps<{ label: string; hint?: string; count?: number; max?: number }>()
const id = useId()
</script>

<template>
  <div class="field">
    <div class="field__top">
      <label :for="id">{{ label }}</label>
      <span v-if="max" class="field__count" :class="{ 'is-over': (count ?? 0) > max }">{{ count ?? 0 }} / {{ max }}</span>
    </div>
    <slot :id="id" />
    <p v-if="hint" class="field__hint">{{ hint }}</p>
  </div>
</template>

<style scoped>
.field + .field { margin-top: 16px; }
.field__top { display: flex; justify-content: space-between; gap: 12px; margin-bottom: 5px; }
.field label { font-weight: 700; }
.field__count { color: #5d625e; font-size: 0.8125rem; font-variant-numeric: tabular-nums; }
.field__count.is-over { color: #b3121a; font-weight: 700; }
.field__hint { margin: 5px 0 0; color: #5d625e; font-size: 0.8125rem; }
</style>
