<script setup lang="ts">
import type { FigureBlock } from '#shared/types/content'
defineProps<{ value: FigureBlock }>()
</script>

<template>
  <figure class="figure" :class="{ 'figure--bleed': value.fullBleed }">
    <NuxtImg :src="value.image.url" :alt="value.image.alt" :sizes="value.fullBleed ? 'xs:100vw md:100vw lg:100vw' : 'xs:100vw md:720px'" format="webp" loading="lazy" />
    <figcaption v-if="value.caption">{{ value.caption }}</figcaption>
  </figure>
</template>

<style scoped>
.figure { margin: 48px 0; }
.figure img { width: 100%; }
.figure--bleed { margin-inline: calc(50% - 50vw); }
figcaption { margin-top: 10px; padding-inline: 0; font-size: var(--step--1); color: var(--c-ink-mute); }
.figure--bleed figcaption { padding-inline: var(--gutter); }
</style>
