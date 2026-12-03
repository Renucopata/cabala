<script setup lang="ts">
import type { VideoBlock } from '#shared/types/content'
defineProps<{ value: VideoBlock }>()
</script>

<template>
  <figure class="video">
    <video :src="value.src" :poster="value.poster" controls playsinline preload="none" />
    <figcaption v-if="value.caption">{{ value.caption }}</figcaption>
  </figure>
</template>

<style scoped>
.video { margin: 48px calc(50% - 50vw); padding-inline: var(--gutter); }
video { width: 100%; max-width: 1200px; aspect-ratio: 16 / 9; background: #111; }
figcaption { margin-top: 10px; font-size: var(--step--1); color: var(--c-ink-mute); }
</style>
