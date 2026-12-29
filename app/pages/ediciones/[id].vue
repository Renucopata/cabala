<script setup lang="ts">
import type { EditionSummary } from '#shared/types/edition'
import { editionName, monthYear, shortMonth } from '~/utils/editions'

definePageMeta({ key: (route) => route.path })

const route = useRoute()
const { data: edition, error } = await useEdition(String(route.params.id))
if (error.value || !edition.value) throw createError({ statusCode: error.value?.statusCode === 404 ? 404 : 503, message: 'No se pudo cargar la edición', fatal: true })
const e = edition.value

const root = ref<HTMLElement | null>(null)
const openCover = useCoverTransition()
function open(ev: MouseEvent, to: EditionSummary) {
  if (!plainClick(ev)) return
  ev.preventDefault()
  // The page's own cover gives up its place to the one arriving.
  root.value?.querySelector<HTMLElement>('.top__cover')?.style.setProperty('view-transition-name', 'none')
  void openCover(to.id, (ev.currentTarget as HTMLElement).querySelector('img'))
}
const neighbours = [
  ...(e.newer ? [{ label: 'La siguiente', edition: e.newer }] : []),
  ...(e.older ? [{ label: 'La anterior', edition: e.older }] : []),
]

const photoUrl = usePhotoUrl()
const { siteUrl } = useRuntimeConfig().public
const title = `${e.number ? `Cábala ${e.number}: ` : ''}${e.title} | Revista Cábala`
const description = `${monthYear(e)}.${e.count ? ` ${e.count} artículos.` : ''}`
useSeoMeta({ title, description, ogTitle: title, ogDescription: description, ogType: 'article', ogImage: absoluteUrl(photoUrl(e.cover.url, 640, 'jpeg'), siteUrl) })
</script>

<template>
  <main ref="root" class="edition" :style="{ '--c': e.spine }">
    <SiteHeader />
    <section class="top">
      <NuxtImg class="top__cover" :src="e.cover.url" :alt="e.cover.alt" width="640" height="934" format="webp" fetchpriority="high" />
      <div class="top__text">
        <p class="top__date">{{ monthYear(e) }}</p>
        <p v-if="e.number" class="top__num" aria-hidden="true">{{ e.number }}</p>
        <h1><span v-if="e.number" class="visually-hidden">{{ editionName(e) }}: </span>{{ e.title }}</h1>
        <div v-if="e.album || e.pdf" class="top__go">
          <NuxtLink v-if="e.album" to="/">Abrir el álbum</NuxtLink>
          <a v-if="e.pdf" :href="e.pdf" target="_blank" rel="noopener">Leer la revista en PDF</a>
        </div>
      </div>
    </section>

    <div class="body">
      <section v-if="e.contents.length" class="contents" aria-labelledby="contents">
        <h2 id="contents">En esta edición</h2>
        <!-- Until the migration, past articles open on the current site. -->
        <ol>
          <li v-for="a in e.contents" :key="a.url">
            <NuxtLink :to="a.url" :target="a.url.startsWith('/') ? undefined : '_blank'"><small>{{ a.section }}</small><span>{{ a.title }}</span></NuxtLink>
          </li>
        </ol>
      </section>
      <section v-if="e.editorial.text.length" class="editorial" aria-labelledby="editorial">
        <h2 id="editorial">Editorial</h2>
        <h3 v-if="e.editorial.title">{{ e.editorial.title }}</h3>
        <p v-if="e.editorial.author" class="editorial__by">Por {{ e.editorial.author }}</p>
        <p v-for="(p, i) in e.editorial.text" :key="i">{{ p }}</p>
      </section>
    </div>

    <nav class="more" aria-label="Otras ediciones">
      <NuxtLink v-for="n in neighbours" :key="n.edition.id" :to="`/ediciones/${n.edition.id}`" class="more__one" @click="open($event, n.edition)">
        <NuxtImg :src="n.edition.cover.url" alt="" width="180" height="263" densities="x1 x2" format="webp" loading="lazy" />
        <span><small>{{ n.label }}</small><b>{{ n.edition.number ?? 'Guía' }}</b><small>{{ shortMonth(n.edition) }}</small></span>
      </NuxtLink>
      <NuxtLink to="/ediciones" class="more__all">Ver todas las ediciones</NuxtLink>
    </nav>
  </main>
</template>

<style scoped>
.edition { position: relative; overflow-x: clip; padding: clamp(74px, 11vw, 120px) 0 var(--space-section); }
.edition::before { content: ''; position: absolute; inset: 0 0 auto; height: 110svh; background: var(--c); opacity: 0.6; mask-image: radial-gradient(90% 74% at 30% 20%, #000, transparent); -webkit-mask-image: radial-gradient(90% 74% at 30% 20%, #000, transparent); pointer-events: none; }
.edition > * { position: relative; }
.edition > .site-header { position: absolute; }
.top { display: grid; gap: 26px; max-width: 1180px; margin: 0 auto; padding: 0 var(--gutter); }
.top__cover { width: min(66vw, 300px); height: auto; margin: 0 auto; box-shadow: 0 0 0 1px #ffffff40, 0 24px 50px rgb(0 0 0 / 0.75); view-transition-name: portada; }
.top__date { margin: 0 0 20px; font-weight: 600; line-height: 1; }
.top__num { margin: 0 0 14px; font: 900 clamp(6rem, 34vw, 15rem) / 0.76 var(--font-display); font-stretch: 62%; letter-spacing: -0.02em; }
.top h1 { margin: 0; max-width: 22ch; font: 900 clamp(1.5rem, 5.6vw, 2.9rem) / 1.02 var(--font-display); font-stretch: 100%; text-wrap: balance; }
.top__go { display: flex; flex-wrap: wrap; gap: 12px; margin-top: 24px; }
.top__go a { padding: 16px 20px 15px; border: 2px solid #fff; font: 800 1rem / 1 var(--font-display); font-stretch: 105%; text-decoration: none; }
.top__go a:first-child, .top__go a:hover { background: #fff; color: #000; }
.top__go a:first-child:hover { background: var(--c-red); border-color: var(--c-red); color: #fff; }

.body { display: grid; gap: var(--space-section); max-width: 1180px; margin: var(--space-section) auto 0; padding: 0 var(--gutter); }
.body h2 { margin: 0 0 18px; font: 900 var(--step-2) / 1 var(--font-display); font-stretch: 130%; }
.contents ol { margin: 0; padding: 0; list-style: none; border-bottom: 1px solid #ffffff38; }
.contents a { display: grid; gap: 4px; padding: 13px 0; border-top: 1px solid #ffffff38; line-height: 1.3; text-decoration: none; }
.contents small { font-size: var(--step--1); color: var(--c-ink-soft); }
.contents span { font-weight: 700; overflow-wrap: anywhere; }
.contents a:hover span { text-decoration: underline; text-decoration-color: var(--c-red); text-decoration-thickness: 3px; text-underline-offset: 4px; }
.editorial { max-width: var(--measure); }
.editorial h3 { margin: 0 0 8px; font: 800 var(--step-1) / 1.15 var(--font-display); text-wrap: balance; }
.editorial__by { margin: 0 0 20px; font-size: var(--step--1); color: var(--c-ink-soft); }
.editorial p:not(.editorial__by) { margin: 0 0 1.1em; color: var(--c-ink-soft); overflow-wrap: break-word; }

.more { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; max-width: 1180px; margin: var(--space-section) auto 0; padding: 0 var(--gutter); }
.more__one { display: grid; gap: 12px; text-decoration: none; }
.more__one img { width: 100%; max-width: 180px; height: auto; box-shadow: 0 0 0 1px #ffffff40; transition: transform 0.3s var(--ease-flag); }
.more__one:hover img { transform: translateY(-8px) rotate(-1.5deg); }
.more__one span { display: grid; gap: 6px; line-height: 1; }
.more__one b { font: 900 2.6rem / 0.9 var(--font-display); font-stretch: 60%; }
.more__one small { font-size: var(--step--1); }
.more__all { grid-column: 1 / -1; padding: 18px; border: 2px solid #fff; font: 800 1.0625rem / 1 var(--font-display); text-align: center; text-decoration: none; }
.more__all:hover { background: #fff; color: #000; }
@media (min-width: 860px) {
  .top { grid-template-columns: minmax(0, 380px) minmax(0, 1fr); align-items: center; gap: 64px; }
  .top__cover { width: 100%; }
  .body { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 64px; }
  .more { grid-template-columns: auto auto 1fr; gap: 40px; align-items: center; }
  .more__one { grid-template-columns: 120px auto; align-items: center; }
  .more__all { grid-column: auto; justify-self: end; padding-inline: 28px; }
}
</style>

<style>
::view-transition-group(portada) { animation-duration: 0.55s; animation-timing-function: cubic-bezier(0.5, 0, 0.15, 1); }
::view-transition-old(root), ::view-transition-new(root) { animation-duration: 0.35s; }
</style>
