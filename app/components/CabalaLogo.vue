<script setup lang="ts">
import { BALL_PATH, LETTERS, LOGO_VIEWBOX } from '~/brand/logo-paths'

// The L and the last A share one welded shape, so each shape is drawn once.
const shapes = [...new Set(LETTERS.map((l) => l.d))]
</script>

<template>
  <svg :viewBox="LOGO_VIEWBOX" fill="#fff" fill-rule="evenodd" aria-hidden="true">
    <path :d="BALL_PATH" />
    <path v-for="(d, i) in shapes" :key="i" :d="d" />
  </svg>
</template>
