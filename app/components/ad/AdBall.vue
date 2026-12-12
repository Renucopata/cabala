<script setup lang="ts">
/** A plain football, drawn around 0,0 inside another SVG. */
withDefaults(defineProps<{ r?: number; color?: string; ink?: string }>(), { r: 26, color: '#fff', ink: '#111' })
const spokes = [0, 72, 144, 216, 288]
</script>

<template>
  <g :transform="`scale(${r / 26})`">
    <circle r="26" :fill="color" />
    <path d="M0-10 9.5-3.1 5.9 8.1H-5.9L-9.5-3.1Z" :fill="ink" />
    <g :stroke="ink" stroke-width="2" :fill="ink">
      <g v-for="a in spokes" :key="a" :transform="`rotate(${a})`">
        <path d="M0-10V-17" fill="none" />
        <path d="M-6-25.3A26 26 0 0 1 6-25.3L3.6-18H-3.6Z" stroke="none" />
        <path d="M3.6-18 12-13.5" fill="none" /><path d="M-3.6-18-12-13.5" fill="none" />
      </g>
    </g>
    <circle r="25.3" fill="none" :stroke="ink" stroke-width="1.4" />
    <path d="M-22 12A25 25 0 0 0 22 12 30 30 0 0 1-22 12Z" fill="#000" opacity=".16" />
  </g>
</template>
