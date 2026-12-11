<script setup lang="ts">
import gsap from 'gsap'
import type { ArticleSummary } from '#shared/types/content'
import { paginate, PER_PAGE, spreadOf } from '~/utils/album'

const { data: issue, error } = await useIssue('latest')
if (error.value || !issue.value) throw createError({ statusCode: 404, message: 'Edición no encontrada', fatal: true })

const articles = issue.value.articles
const pages = paginate(articles)
const { placed, place, clear } = usePlacedStickers(issue.value.number, articles.map((a) => a.slug))

const root = ref<HTMLElement | null>(null)
const book = ref<HTMLElement | null>(null)
const page = ref(0)
const nudged = ref<string | null>(null)

const tray = computed(() =>
  articles
    .map((article, i) => {
      const p = Math.floor(i / PER_PAGE)
      return { article, number: i + 1, onPage: p === page.value, onSpread: spreadOf(p) === spreadOf(page.value) }
    })
    .filter((it) => !placed.value.includes(it.article.slug)),
)

const enterArticle = useStickerEnter()
function enter(article: ArticleSummary) {
  const photo = root.value?.querySelector<HTMLElement>(`[data-slot="${article.slug}"] .sticker__photo`)
  if (!root.value || !book.value || !photo) return navigateTo(`/articulos/${article.slug}`)
  return enterArticle(article, photo, book.value, [...root.value.querySelectorAll<HTMLElement>('[data-chrome]')])
}

const { dragging, onPointerDown, onClick } = useStickerDrag({
  root,
  book,
  async onLand(slug) {
    const article = articles.find((a) => a.slug === slug)!
    place(slug)
    await nextTick()
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return void enter(article)
    // The page gives a little under the thumb, then we go in.
    gsap.fromTo(book.value, { scale: 0.988 }, { scale: 1, duration: 0.3, ease: 'back.out(3)' })
    setTimeout(() => void enter(article), 380)
  },
})

function open(e: MouseEvent, article: ArticleSummary) {
  if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || e.button !== 0) return
  e.preventDefault()
  void enter(article)
}

/** Points at the loose sticker that belongs to an empty space. */
async function nudge(slug: string) {
  nudged.value = null
  await nextTick()
  nudged.value = slug
}
let hintTimer: ReturnType<typeof setTimeout> | undefined
onMounted(() => {
  if (!placed.value.length && articles[0]) hintTimer = setTimeout(() => void nudge(articles[0]!.slug), 900)
})
onBeforeUnmount(() => clearTimeout(hintTimer))

useSeoMeta({
  title: `Revista Cábala #${issue.value.number}: el álbum`,
  description: 'Pega cada figurita en su lugar y entra a leer su historia.',
})
</script>

<template>
  <main v-if="issue" ref="root" class="album">
    <h1 class="visually-hidden">Revista Cábala, edición {{ issue.number }}</h1>
    <SiteHeader :issue="issue.number" data-chrome />
    <div class="album__table">
      <div ref="book" class="book">
        <AlbumOpening
          class="leaf leaf--left leaf--wide-only"
          :class="{ 'is-spread': spreadOf(page) === 0 }"
          :issue="issue"
          :placed="placed"
          data-leaf="open"
        />
        <AlbumPage
          v-for="(items, i) in pages"
          :key="i"
          class="leaf"
          :class="[i % 2 ? 'leaf--left' : 'leaf--right', { 'is-page': i === page, 'is-spread': spreadOf(i) === spreadOf(page) }]"
          :data-leaf="i"
          :articles="items"
          :index="i"
          :issue="issue.number"
          :placed="placed"
          :dragging="dragging"
          @open="open"
          @nudge="nudge"
        />
      </div>
    </div>
    <AlbumTray
      data-chrome
      :items="tray"
      :dragging="dragging"
      :hint="!placed.length"
      :nudged="nudged"
      @grab="(e, a) => onPointerDown(e, a.slug)"
      @tap="(e, a) => onClick(e, a.slug)"
    >
      <div v-if="!tray.length" class="done">
        <p>Toca una figurita para volver a leerla.</p>
        <button type="button" @click="clear">Despegar todas</button>
      </div>
    </AlbumTray>
  </main>
</template>

<style scoped>
.album {
  --tray-h: clamp(148px, 25svh, 236px);
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  grid-template-rows: minmax(0, 1fr) var(--tray-h);
  height: 100svh;
  min-height: 480px;
  overflow: hidden;
  /* Two floodlights over a dark stand. */
  background:
    radial-gradient(60% 45% at 12% -8%, rgb(255 255 255 / 0.2), transparent 70%),
    radial-gradient(60% 45% at 88% -8%, rgb(255 255 255 / 0.2), transparent 70%),
    linear-gradient(#000 55%, #06331e);
}
.album__table {
  container-type: size;
  display: grid;
  place-items: center;
  min-height: 0;
  margin: clamp(58px, 10vw, 76px) clamp(12px, 3vw, 40px) 0;
}
.book {
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  grid-template-rows: minmax(0, 1fr);
  width: min(100cqw, 100cqh * 0.82);
  height: min(100cqh, 140cqw);
  perspective: 1800px;
  box-shadow: 0 22px 44px rgb(0 0 0 / 0.7);
}
.leaf { grid-area: 1 / 1; visibility: hidden; border-radius: 3px; backface-visibility: hidden; }
.leaf.is-page { visibility: visible; }
.leaf--wide-only { display: none; }

.done { position: absolute; inset: 26px 16px auto; display: grid; justify-items: center; gap: 12px; text-align: center; }
.done p { margin: 0; line-height: 1.3; }
.done button {
  padding: 12px 18px;
  border: 2px solid #fff;
  background: none;
  color: #fff;
  font: 800 0.9375rem / 1 var(--font-display);
  font-stretch: 110%;
  cursor: pointer;
}
.done button:hover { background: #fff; color: #000; }

@media (min-width: 960px) {
  .book { grid-template-columns: repeat(2, minmax(0, 1fr)); width: min(100cqw, 100cqh * 1.72); height: min(100cqh, 100cqw / 1.5); }
  .leaf--wide-only { display: block; }
  .leaf--left { grid-area: 1 / 1; border-radius: 4px 0 0 4px; }
  .leaf--right { grid-area: 1 / 2; border-radius: 0 4px 4px 0; }
  .leaf.is-page { visibility: hidden; }
  .leaf.is-spread { visibility: visible; }
  /* The fold between the two pages. */
  .leaf::after { content: ''; position: absolute; inset: 0; pointer-events: none; }
  .leaf--left::after { background: linear-gradient(270deg, rgb(0 0 0 / 0.34), transparent 9%); }
  .leaf--right::after { background: linear-gradient(90deg, rgb(0 0 0 / 0.34), transparent 9%); }
}
</style>
