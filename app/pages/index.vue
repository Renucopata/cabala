<script setup lang="ts">
import gsap from 'gsap'
import type { Ad, AdPlacement } from '#shared/types/ads'
import type { ArticleSummary } from '#shared/types/content'
import { adsFor } from '~/utils/ads'
import { paginate, PER_PAGE, placedKey, spreadOf } from '~/utils/album'
import { trackAd } from '~/utils/track-ad'

const { data: issue, error } = await useIssue('latest')
if (error.value || !issue.value) throw createError({ statusCode: error.value?.statusCode === 404 ? 404 : 503, message: 'No se pudo cargar el álbum', fatal: true })

const articles = issue.value.articles
const pages = paginate(articles)
const { placed, place, clear } = usePlacedStickers(issue.value.number, articles.map((a) => a.slug))

const { data: ads } = await useIssueAds(issue.value.number)
const boardAds = adsFor(ads.value, 'album-board')
/** The golden ticket. Kept apart from the articles, so it never counts towards a full page. */
const goldAd = adsFor(ads.value, 'album-sticker')[0]
const gold = usePlacedStickers(`${issue.value.number}:dorada`, goldAd ? [goldAd.id] : [])
const goldPlaced = computed(() => gold.placed.value.length > 0)
const sheet = ref<{ ad: Ad; placement: AdPlacement } | null>(null)

const root = ref<HTMLElement | null>(null)
const book = ref<HTMLElement | null>(null)
const page = useAlbumPage()
const nudged = ref<string | null>(null)
const { wide, turn, canTurn, goTo, onSwipeStart, onSwipeEnd } = useAlbumTurn(book, page, pages.length)

// Phones see one page, wide screens a pair. Both are marked here and CSS picks one.
const tray = computed(() =>
  articles
    .map((article, i) => {
      const p = Math.floor(i / PER_PAGE)
      return { article, page: p, number: i + 1, onPage: p === page.value, onSpread: spreadOf(p) === spreadOf(page.value) }
    })
    .filter((it) => !placed.value.includes(it.article.slug)),
)
const pageDone = computed(() => !tray.value.some((it) => it.onPage))
const spreadDone = computed(() => !tray.value.some((it) => it.onSpread))
// Once a page is complete its "read again" note takes the tray, so the ticket steps aside.
const ticket = computed(() =>
  goldAd && !goldPlaced.value
    ? { ad: goldAd, onPage: page.value === 0 && !pageDone.value, onSpread: spreadOf(page.value) === 0 && !spreadDone.value }
    : null,
)
const hint = computed(() => {
  if (!placed.value.length) return 'Arrastra la figurita a su lugar'
  if (pages.length < 2) return ''
  const shown = pages.map((_, i) => i).filter((i) => (wide.value ? spreadOf(i) === spreadOf(page.value) : i === page.value))
  return `${shown.length > 1 ? 'Páginas' : 'Página'} ${shown.map((i) => i + 1).join(' y ')} de ${pages.length}`
})

const intro = useIntro()
const { playing, skip } = useAlbumIntro(root, book)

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
    if (slug === goldAd?.id) return void stickGold()
    const article = articles.find((a) => a.slug === slug)!
    place(slug)
    await nextTick()
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return void enter(article)
    press()
    setTimeout(() => void enter(article), 380)
  },
})

/** The page gives a little under the thumb. */
const press = () => gsap.fromTo(book.value, { scale: 0.988 }, { scale: 1, duration: 0.3, ease: 'back.out(3)', clearProps: 'transform' })

function openGold() {
  trackAd(goldAd!.id, 'album-sticker', 'open')
  sheet.value = { ad: goldAd!, placement: 'album-sticker' }
}
async function stickGold() {
  gold.place(goldAd!.id)
  await nextTick()
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return openGold()
  press()
  setTimeout(() => { if (!left) openGold() }, 380)
}
/** Its space: opens the ad, or points at the loose ticket. */
function tapGold() {
  if (goldPlaced.value) openGold()
  else if (wide.value ? ticket.value?.onSpread : ticket.value?.onPage) void nudge(goldAd!.id)
  else void stickGold()
}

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

// Completing a page is celebrated once, when the reader comes back to it.
const partyKey = `${placedKey(issue.value.number)}:fiesta`
const party = ref(false)
function celebrate() {
  if (!pages[page.value]?.every((a) => placed.value.includes(a.slug))) return
  try {
    const seen: number[] = JSON.parse(localStorage.getItem(partyKey) ?? '[]')
    if (seen.includes(page.value)) return
    localStorage.setItem(partyKey, JSON.stringify([...seen, page.value]))
  } catch { return }
  party.value = !matchMedia('(prefers-reduced-motion: reduce)').matches
}
function startAgain() {
  clear()
  gold.clear()
  page.value = 0
  try { localStorage.removeItem(partyKey) } catch { /* private mode */ }
}

const onKey = (e: KeyboardEvent) => {
  if (intro.active() || sheet.value) return
  if (e.key === 'ArrowRight') void turn(1)
  else if (e.key === 'ArrowLeft') void turn(-1)
}
let hintTimer: ReturnType<typeof setTimeout> | undefined
let left = false
function ready() {
  if (left) return
  if (!placed.value.length && articles[0]) hintTimer = setTimeout(() => void nudge(articles[0]!.slug), 900)
  celebrate()
}
onMounted(() => {
  window.addEventListener('keydown', onKey)
  if (intro.active()) void intro.done.then(ready)
  else ready()
})
onBeforeUnmount(() => {
  left = true
  window.removeEventListener('keydown', onKey)
  clearTimeout(hintTimer)
})

const photoUrl = usePhotoUrl()
const { siteUrl } = useRuntimeConfig().public
const title = `Revista Cábala #${issue.value.number}: el álbum`
const description = 'Pega cada figurita en su lugar y entra a leer su historia.'
useSeoMeta({
  title,
  description,
  ogTitle: title,
  ogDescription: description,
  ogType: 'website',
  ogImage: articles[0] ? absoluteUrl(photoUrl(articles[0].hero.url, 1280, 'jpeg'), siteUrl) : undefined,
  twitterCard: 'summary_large_image',
})
</script>

<template>
  <main v-if="issue" ref="root" class="album">
    <h1 class="visually-hidden">Revista Cábala, edición {{ issue.number }}</h1>
    <SiteHeader :issue="issue.number" data-chrome />
    <AlbumIntro v-if="playing" @skip="skip" />
    <div class="album__table">
      <div ref="book" class="book" @pointerdown="onSwipeStart" @pointerup="onSwipeEnd">
        <div v-if="playing" class="extra block" aria-hidden="true" />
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
          :gold="i === 0 && goldAd ? { ad: goldAd, placed: goldPlaced } : null"
          @gold="tapGold"
          @open="open"
          @nudge="nudge"
        />
        <AlbumEnd
          v-if="pages.length % 2 === 0"
          class="leaf leaf--right leaf--wide-only"
          :class="{ 'is-spread': spreadOf(page) === pages.length / 2 }"
          data-leaf="end"
        />
        <!-- Only for the intro: a loose page (the opening page is its other side) and the cover. -->
        <div v-if="playing" class="extra flap" aria-hidden="true">
          <AlbumEnd class="flap__face" />
          <AlbumOpening class="flap__face flap__back" :issue="issue" :placed="placed" />
        </div>
        <AlbumCover v-if="playing" class="extra" :issue="issue.number" aria-hidden="true" />
      </div>
    </div>
    <AdBoard v-if="boardAds.length" class="album__board" :ads="boardAds" placement="album-board" data-chrome @open="(ad) => (sheet = { ad, placement: 'album-board' })" />
    <AlbumTray
      data-chrome
      :ticket="ticket"
      @grab-ticket="(e) => onPointerDown(e, goldAd!.id)"
      @tap-ticket="(e) => onClick(e, goldAd!.id)"
      :items="tray"
      :dragging="dragging"
      :nudged="nudged"
      @grab="(e, a) => onPointerDown(e, a.slug)"
      @tap="(e, a) => onClick(e, a.slug)"
    >
      <template #bar>
        <button v-if="pages.length > 1" type="button" aria-label="Página anterior" :disabled="!canTurn(-1)" @click="turn(-1)">
          <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M13 3 6 10l7 7" /></svg>
        </button>
        <span aria-live="polite">{{ hint }}</span>
        <button v-if="pages.length > 1" type="button" aria-label="Página siguiente" :disabled="!canTurn(1)" @click="turn(1)">
          <svg viewBox="0 0 20 20" aria-hidden="true"><path d="m7 3 7 7-7 7" /></svg>
        </button>
      </template>
      <div class="done" :class="{ 'done--page': pageDone, 'done--spread': spreadDone }">
        <p>Toca una figurita para volver a leerla.</p>
        <button v-if="tray.length" type="button" @click="goTo(tray[0]!.page)">Seguir pegando</button>
        <button v-else-if="articles.length" type="button" @click="startAgain">Despegar todas</button>
      </div>
    </AlbumTray>
    <AdSheet :ad="sheet?.ad ?? null" :placement="sheet?.placement ?? 'album-board'" @close="sheet = null" />
    <AlbumCelebration v-if="party" @end="party = false" />
  </main>
</template>

<style scoped>
.album {
  --tray-h: clamp(140px, 23svh, 226px);
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  grid-template-rows: minmax(0, 1fr) auto var(--tray-h);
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
  margin: clamp(56px, 10vw, 76px) clamp(12px, 3vw, 40px) clamp(8px, 1.6svh, 18px);
}
.book {
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  grid-template-rows: minmax(0, 1fr);
  width: min(100cqw, 100cqh * 0.82);
  height: min(100cqh, 152cqw);
  perspective: 1800px;
  box-shadow: 0 22px 44px rgb(0 0 0 / 0.7);
  touch-action: pan-y pinch-zoom; /* sideways swipes turn the page */
}
.leaf { grid-area: 1 / 1; visibility: hidden; border-radius: 3px; }
.leaf.is-page { visibility: visible; }
.leaf--wide-only { display: none; }

/* The full intro plays with the album itself, over a black layer (AlbumIntro, z-index 4). */
.extra { display: none; grid-area: 1 / 1; }
html.has-intro .extra { display: block; }
html.has-intro .album__table { position: relative; z-index: 5; }
html.has-intro .book { opacity: 0; }
html.has-intro [data-chrome] { opacity: 0; }
html.has-intro .leaf--wide-only { visibility: hidden; }
.cover.extra { z-index: 8; }
.flap { z-index: 7; transform-style: preserve-3d; transform-origin: 0 50%; }
.flap__face { position: absolute; inset: 0; backface-visibility: hidden; -webkit-backface-visibility: hidden; }
.flap__back { transform: rotateY(180deg); }
/* The pages under the cover, seen edge on. */
.block { border-radius: 3px; box-shadow: 1px 1px #deded6, 2px 2px #8f8f88, 3px 3px #deded6, 4px 4px #8f8f88, 5px 5px #deded6, 6px 6px #8f8f88, 7px 7px #deded6, 8px 8px #6e6e68; }

.album__board { z-index: 3; }
.album > .tray { grid-row: 3; } /* also when the issue has no ads */

.done { position: absolute; inset: 34px 16px auto; display: none; justify-items: center; gap: 12px; text-align: center; }
.done--page { display: grid; }
.done p { margin: 0; line-height: 1.3; }
.done button {
  padding: 13px 18px;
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
  .extra { grid-area: 1 / 2; }
  .leaf--right { grid-area: 1 / 2; border-radius: 0 4px 4px 0; }
  .leaf.is-page { visibility: hidden; }
  .leaf.is-spread { visibility: visible; }
  /* The fold between the two pages. */
  .leaf::after { content: ''; position: absolute; inset: 0; pointer-events: none; }
  .flap__back::after { content: ''; position: absolute; inset: 0; }
  .leaf--left::after, .flap__back::after { background: linear-gradient(270deg, rgb(0 0 0 / 0.34), transparent 9%); }
  .leaf--right::after { background: linear-gradient(90deg, rgb(0 0 0 / 0.34), transparent 9%); }
  .done--page { display: none; }
  .done--spread { display: grid; }
}
</style>
