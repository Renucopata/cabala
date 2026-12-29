<script setup lang="ts">
import type { View } from '~/utils/editions'

/** Switches between the three ways to look at the archive. They are links, so a view can be shared. */
defineProps<{ view: View }>()
const items: { view: View; label: string }[] = [
  { view: 'repisa', label: 'Repisa' },
  { view: 'estante', label: 'Estante' },
  { view: 'lista', label: 'Lista' },
]
</script>

<template>
  <nav class="views" aria-label="Cómo ver las ediciones">
    <NuxtLink
      v-for="it in items"
      :key="it.view"
      :to="{ path: '/ediciones', query: it.view === 'repisa' ? {} : { vista: it.view } }"
      :class="{ on: it.view === view }"
      :aria-current="it.view === view ? 'page' : undefined"
    >{{ it.label }}</NuxtLink>
  </nav>
</template>

<style scoped>
.views { display: flex; border: 2px solid #fff; }
.views a {
  padding: 12px clamp(9px, 2.6vw, 20px) 11px;
  font: 800 0.9375rem / 1 var(--font-display);
  font-stretch: 92%;
  text-decoration: none;
  transition: background 0.2s, color 0.2s;
}
.views a + a { border-left: 2px solid #fff; }
.views a:hover { background: #ffffff26; }
.views a.on { background: #fff; color: #000; }
@media (min-width: 720px) { .views a { font-stretch: 112%; } }
</style>
