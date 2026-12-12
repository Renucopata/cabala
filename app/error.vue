<script setup lang="ts">
import type { NuxtError } from '#app'
import { INTRO_KEY } from '~/utils/intro'

const props = defineProps<{ error: NuxtError }>()
const missing = computed(() => props.error.statusCode === 404)

// The head script gave this page the visit's intro. Hand it back for the next one.
onMounted(() => {
  if (!useIntro().active()) return
  document.documentElement.classList.remove('has-intro')
  try { sessionStorage.removeItem(INTRO_KEY) } catch { /* storage blocked */ }
})
useSeoMeta({ title: () => (missing.value ? 'Fuera de juego | Revista Cábala' : 'Se cortó la jugada | Revista Cábala') })
</script>

<template>
  <main class="oops">
    <SiteHeader />
    <FlagStripe :skew="-6" thickness="clamp(48px, 12vw, 110px)" />
    <h1 v-if="missing"><span>Fuera</span><span>de juego</span></h1>
    <h1 v-else><span>Se cortó</span><span>la jugada</span></h1>
    <p>{{ missing ? 'Esta página no existe o cambió de lugar.' : 'No pudimos cargar esta página. Revisa tu conexión e intenta de nuevo.' }}</p>
    <div class="oops__actions">
      <!-- Plain links: they work even if the app never started, which may be why we are here. -->
      <a v-if="!missing" href="">Intentar de nuevo</a>
      <a href="/">Ir al álbum</a>
    </div>
  </main>
</template>

<style scoped>
.oops { display: grid; align-content: center; gap: 26px; min-height: 100svh; overflow: hidden; }
.oops h1 { display: grid; margin: 0; padding: 0 var(--gutter); font-family: var(--font-display); font-weight: 900; line-height: 0.84; text-transform: uppercase; }
.oops h1 span:first-child { font-size: clamp(2.2rem, 11vw, 6rem); font-stretch: 150%; }
.oops h1 span:last-child { font-size: clamp(4rem, 20vw, 10rem); font-stretch: 58%; color: var(--c-red); }
.oops p { margin: 0; padding: 0 var(--gutter); max-width: 40ch; line-height: 1.5; }
.oops__actions { display: flex; flex-wrap: wrap; gap: 12px; padding: 0 var(--gutter); }
.oops__actions a { padding: 14px 20px; border: 2px solid #fff; background: none; color: #fff; font: 800 1rem / 1 var(--font-display); font-stretch: 110%; text-decoration: none; }
.oops__actions a:first-child, .oops__actions a:hover { background: #fff; color: #000; }
</style>
