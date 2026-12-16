<script setup lang="ts">
/**
 * Frame of the editors' panel. This is a demonstration of the CMS screens: it reads
 * the real content but saves nothing. The real CMS adds sign-in and storage.
 */
defineProps<{ title: string; back?: { to: string; label: string } }>()
const { message } = usePanelToast()
useHead({ htmlAttrs: { class: 'is-panel' } })
useSeoMeta({ robots: 'noindex, nofollow' })
</script>

<template>
  <div class="panel">
    <p class="panel__demo" role="note">Demostración del panel de edición: puedes probarlo todo, pero los cambios no se guardan.</p>
    <div class="panel__frame">
      <nav class="panel__nav" aria-label="Panel">
        <NuxtLink to="/panel" class="panel__brand"><CabalaLogo class="panel__logo" /><span>Panel</span></NuxtLink>
        <NuxtLink to="/panel" exact-active-class="is-here">Edición 108</NuxtLink>
        <NuxtLink to="/panel/articulos/nuevo" active-class="is-here">Nuevo artículo</NuxtLink>
        <NuxtLink to="/panel/anuncios/nuevo" active-class="is-here">Nuevo anuncio</NuxtLink>
        <a href="/" target="_blank" rel="noopener" class="panel__site">Ver el sitio</a>
      </nav>
      <main class="panel__main">
        <header class="panel__head">
          <NuxtLink v-if="back" :to="back.to" class="panel__back">‹ {{ back.label }}</NuxtLink>
          <div class="panel__titlebar">
            <h1>{{ title }}</h1>
            <div class="panel__actions"><slot name="actions" /></div>
          </div>
        </header>
        <slot />
      </main>
    </div>
    <p class="panel__toast" :class="{ 'is-on': message }" role="status">{{ message }}</p>
  </div>
</template>

<style>
html.is-panel, html.is-panel body { background: #e9ecea; color: #141614; }
html.is-panel .gl-stage { display: none; }
</style>

<style scoped>
.panel {
  --p-ink: #141614;
  --p-mute: #5d625e;
  --p-line: #cdd2ce;
  --p-surface: #fff;
  --p-field: #f6f7f6;
  --p-go: #0a653a;
  min-height: 100vh;
  font-size: 0.9375rem;
  line-height: 1.45;
}
.panel__demo { margin: 0; padding: 9px 16px; background: #141614; color: #fff; font-size: 0.8125rem; text-align: center; }
.panel__frame { display: grid; grid-template-columns: 216px minmax(0, 1fr); min-height: calc(100vh - 38px); }
.panel__nav { position: sticky; top: 0; align-self: start; display: grid; gap: 2px; padding: 18px 12px; height: calc(100vh - 38px); border-right: 1px solid var(--p-line); align-content: start; }
.panel__nav a { padding: 9px 12px; border-radius: 6px; color: var(--p-ink); text-decoration: none; font-weight: 600; }
.panel__nav a:hover { background: #dde1de; }
.panel__nav a.is-here { background: var(--p-ink); color: #fff; }
.panel__nav .panel__brand { display: flex; align-items: center; gap: 10px; margin-bottom: 14px; padding: 4px 12px; background: none; font: 900 1.125rem / 1 var(--font-display); font-stretch: 120%; }
.panel__nav .panel__brand:hover { background: none; }
.panel__logo { width: 64px; filter: invert(1); }
.panel__nav .panel__site { margin-top: 18px; color: var(--p-mute); font-weight: 500; }
.panel__main { min-width: 0; padding: 26px clamp(16px, 3vw, 40px) 80px; }
.panel__back { display: inline-block; margin-bottom: 6px; color: var(--p-mute); text-decoration: none; font-weight: 600; }
.panel__titlebar { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px 24px; margin-bottom: 22px; }
.panel__titlebar h1 { margin: 0; font: 900 clamp(1.75rem, 3vw, 2.5rem) / 1 var(--font-display); font-stretch: 75%; }
.panel__actions { display: flex; flex-wrap: wrap; gap: 8px; }
.panel__toast {
  position: fixed;
  left: 50%;
  bottom: 20px;
  z-index: 20;
  max-width: min(92vw, 520px);
  margin: 0;
  padding: 12px 18px;
  border-radius: 8px;
  background: #141614;
  color: #fff;
  translate: -50% calc(100% + 40px);
  visibility: hidden;
  transition: translate 0.3s var(--ease-flag), visibility 0s 0.3s;
}
.panel__toast.is-on { translate: -50% 0; visibility: visible; transition: translate 0.3s var(--ease-flag); }
.panel :deep(.btn) { display: inline-flex; align-items: center; gap: 6px; min-height: 40px; padding: 0 16px; border: 1px solid var(--p-ink); border-radius: 6px; background: var(--p-surface); color: var(--p-ink); font: 700 0.9375rem / 1 var(--font-body); text-decoration: none; cursor: pointer; }
.panel :deep(.btn:hover) { background: #dde1de; }
.panel :deep(.btn--go) { border-color: var(--p-go); background: var(--p-go); color: #fff; }
.panel :deep(.btn--go:hover) { background: #08532f; }
.panel :deep(.btn--small) { min-height: 32px; padding: 0 10px; font-size: 0.8125rem; }
.panel :deep(.card) { padding: 20px; border: 1px solid var(--p-line); border-radius: 10px; background: var(--p-surface); }
.panel :deep(.card + .card) { margin-top: 16px; }
.panel :deep(.card h2) { margin: 0 0 14px; font: 800 1.125rem / 1.1 var(--font-display); font-stretch: 105%; }
.panel :deep(input:not([type='checkbox'], [type='radio'], [type='range'], [type='color'], [type='file'])), .panel :deep(textarea), .panel :deep(select) {
  width: 100%;
  padding: 9px 11px;
  border: 1px solid var(--p-line);
  border-radius: 6px;
  background: var(--p-field);
  color: var(--p-ink);
  font: 400 0.9375rem / 1.45 var(--font-body);
}
.panel :deep(textarea) { field-sizing: content; min-height: 64px; resize: vertical; }
.panel :deep(:is(input, textarea, select):focus-visible), .panel :deep(.btn:focus-visible) { outline: 3px solid #0a653a66; outline-offset: 1px; border-color: var(--p-go); }
@media (max-width: 820px) {
  .panel__frame { grid-template-columns: minmax(0, 1fr); }
  .panel__nav { position: static; display: flex; flex-wrap: wrap; height: auto; padding: 10px; border-right: 0; border-bottom: 1px solid var(--p-line); }
  .panel__nav .panel__brand { margin: 0 8px 0 0; }
  .panel__nav .panel__site { margin: 0; }
}
</style>
