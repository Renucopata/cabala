<script setup lang="ts">
defineProps<{ issue?: number | null }>()
</script>

<template>
  <header class="site-header">
    <NuxtLink to="/" class="logo" aria-label="Revista Cábala, inicio">
      <img src="/brand/logo.png" alt="" width="525" height="312">
    </NuxtLink>
    <nav class="nav" aria-label="Principal">
      <NuxtLink to="/ediciones">Ediciones</NuxtLink>
      <NuxtLink to="/tienda">Tienda</NuxtLink>
      <span v-if="issue" class="issue">#{{ issue }}</span>
    </nav>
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
.logo { flex: none; }
.logo img { width: auto; height: clamp(34px, 6vw, 48px); }
.nav { display: flex; align-items: center; gap: clamp(4px, 2vw, 18px); }
.nav a {
  padding: 13px 8px;
  font: 800 clamp(0.9375rem, 0.9rem + 0.3vw, 1.0625rem) / 1 var(--font-display);
  font-stretch: 100%;
  text-decoration: none;
}
.nav a:hover, .nav a.router-link-active { text-decoration: underline; text-decoration-color: var(--c-red); text-decoration-thickness: 3px; text-underline-offset: 6px; }
.issue {
  margin-left: 6px;
  font: 900 1rem/1 var(--font-display);
  font-stretch: 130%;
  letter-spacing: 0.01em;
  border: 2px solid currentColor;
  padding: 6px 10px 5px;
}
@media (max-width: 480px) {
  .nav { gap: 2px; }
  .nav a { padding-inline: 7px; font-stretch: 90%; }
  .issue { font-stretch: 95%; padding-inline: 7px; }
}
</style>
