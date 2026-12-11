<script setup lang="ts">
/** At the end of an article: back to the album, with how much of it is filled. */
defineProps<{ stuck: number; total: number }>()
</script>

<template>
  <NuxtLink to="/" class="back">
    <span class="back__slots" aria-hidden="true"><i v-for="n in total" :key="n" :class="{ on: n <= stuck }" /></span>
    <span class="back__label">Volver al álbum</span>
    <span class="back__count">{{ stuck }} de {{ total }} figuritas</span>
  </NuxtLink>
</template>

<style scoped>
.back {
  display: grid;
  justify-items: center;
  gap: 8px;
  margin: var(--space-section) var(--gutter) 0;
  padding: 26px 16px 24px;
  border: 3px dotted #ffffff80;
  border-radius: 6px;
  text-align: center;
  text-decoration: none;
}
.back__slots { display: flex; flex-wrap: wrap; justify-content: center; gap: 6px; max-width: 260px; }
.back__slots i { width: 18px; height: 24px; border: 2px dotted #ffffff80; border-radius: 2px; }
.back__slots i.on { border: 2px solid #fff; background: linear-gradient(var(--c-red) 70%, #fff 70%); }
.back__label { font: 900 var(--step-2) / 1 var(--font-display); font-stretch: 120%; }
.back__count { font-size: var(--step--1); color: var(--c-ink-soft); }
.back:hover { border-color: #fff; background: #ffffff12; }
</style>
