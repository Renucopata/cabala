<script setup lang="ts">
defineProps<{ issue?: number | null }>()
</script>

<template>
  <header class="site-header">
    <NuxtLink to="/" class="logo" aria-label="Revista Cábala, inicio">
      <img src="/brand/logo.png" alt="" width="525" height="312">
    </NuxtLink>
    <span v-if="issue" class="issue">#{{ issue }}</span>
  </header>
</template>

<style scoped>
.site-header {
  position: absolute;
  inset: 0 0 auto;
  z-index: 10;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px var(--gutter);
  background: linear-gradient(rgb(0 0 0 / 0.6), transparent);
}
.logo img { width: auto; height: clamp(34px, 6vw, 48px); }
.issue {
  font: 900 1rem/1 var(--font-display);
  font-stretch: 130%;
  letter-spacing: 0.01em;
  border: 2px solid currentColor;
  padding: 6px 10px 5px;
}
</style>
