<script setup lang="ts">
import type { EditionSummary } from '#shared/types/edition'
import { PER_SHELF, toOrder, toPage, toView, type Order } from '~/utils/editions'

const route = useRoute()
const { data: editions, error } = await useEditions()
if (error.value || !editions.value?.length) throw createError({ statusCode: 503, message: 'No se pudieron cargar las ediciones', fatal: true })

const text = (v: unknown) => (typeof v === 'string' ? v : '')
const view = computed(() => toView(route.query.vista))
const pages = Math.ceil(editions.value.length / PER_SHELF)
const page = computed(() => toPage(route.query.pagina, pages))

const openCover = useCoverTransition()
function open(e: MouseEvent, edition: EditionSummary, cover?: HTMLElement | null) {
  if (!plainClick(e)) return
  e.preventDefault()
  void openCover(edition.id, cover ?? (e.currentTarget as HTMLElement).querySelector<HTMLElement>('.trophy__cover, .row__cover'))
}

// The address remembers where the reader was, so "back" returns there. It is replaced, not added to the history.
const router = useRouter()
let timer: ReturnType<typeof setTimeout> | undefined
function remember(query: Record<string, string>) {
  clearTimeout(timer)
  timer = setTimeout(() => {
    if (route.path === '/ediciones' && view.value === query.vista) void router.replace({ path: '/ediciones', query })
  }, 250)
}
const pick = (e: EditionSummary) => { if (text(route.query.edicion) !== e.id) remember({ vista: 'estante', edicion: e.id }) }
const search = ({ query, order }: { query: string; order: Order }) =>
  remember({ vista: 'lista', ...(query ? { buscar: query } : {}), ...(order === 'recientes' ? {} : { orden: order }) })
onBeforeUnmount(() => clearTimeout(timer))

const photoUrl = usePhotoUrl()
const { siteUrl } = useRuntimeConfig().public
const title = 'Todas las ediciones | Revista Cábala'
const description = `Las ${editions.value.length} ediciones de la revista, desde la primera, de septiembre de 2016.`
useSeoMeta({
  title, description, ogTitle: title, ogDescription: description, ogType: 'website',
  ogImage: absoluteUrl(photoUrl(editions.value[0]!.cover.url, 640, 'jpeg'), siteUrl),
})
</script>

<template>
  <main class="archive" :class="`archive--${view}`">
    <SiteHeader />
    <header class="archive__head">
      <h1>Ediciones</h1>
      <EditionViews :view="view" />
    </header>
    <EditionShelf v-if="view === 'repisa'" :editions="editions" :page="page" :pages="pages" @open="open" />
    <EditionBookcase v-else-if="view === 'estante'" class="archive__case" :editions="editions" :start="text(route.query.edicion)" @pick="pick" @open="open" />
    <EditionList v-else :editions="editions" :query="text(route.query.buscar)" :order="toOrder(route.query.orden)" @change="search" @open="open" />
  </main>
</template>

<style scoped>
.archive { position: relative; min-height: 100svh; padding-top: clamp(66px, 10vw, 84px); background: #000; }
.archive__head { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 0 var(--gutter) 14px; }
.archive__head h1 { margin: 0; font: 900 clamp(1.6rem, 6.4vw, 3.4rem) / 1 var(--font-display); font-stretch: 62%; text-transform: uppercase; }
.archive--estante { display: grid; grid-template-rows: auto minmax(0, 1fr); height: 100svh; min-height: 560px; }
@media (min-width: 720px) { .archive__head h1 { font-stretch: 125%; font-size: clamp(1.8rem, 3.6vw, 3rem); } }
</style>
