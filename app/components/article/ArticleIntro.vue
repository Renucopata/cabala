<script setup lang="ts">
import gsap from 'gsap'
import type { Ad } from '#shared/types/ads'
import type { ArticleSummary } from '#shared/types/content'
import { PER_PAGE } from '~/utils/album'

/**
 * The short first-visit intro (about 2 s) for readers who land on an article:
 * the closed album is there from the first paint, opens, this article's sticker
 * lands in its space, and the view goes through it into the hero photo. The
 * article is complete underneath all along.
 */
const props = defineProps<{ slug: string; articles: ArticleSummary[]; issue: number; placed: string[]; gold?: { ad: Ad; placed: boolean } | null }>()

/** Longest wait for the sticker's photo before it drops anyway. */
const PHOTO_WAIT = 700
const HERO_WAIT = 1000

const intro = useIntro()
const enter = useStickerEnter()
const index = props.articles.findIndex((a) => a.slug === props.slug)
// Only a page that came from the server can have the intro; moving between articles never does.
const playing = ref(index !== -1 && (import.meta.server || !!useNuxtApp().isHydrating))
const pageIndex = Math.floor(index / PER_PAGE)
const items = props.articles.slice(pageIndex * PER_PAGE, (pageIndex + 1) * PER_PAGE)
const stuck = computed(() => [...props.placed.filter((s) => s !== props.slug), props.slug])

const root = ref<HTMLElement | null>(null)
const book = ref<HTMLElement | null>(null)
let tl: gsap.core.Timeline | null = null
let skipped = false
let left = false

function skip() {
  skipped = true
  tl?.timeScale(3)
}

async function end() {
  playing.value = false
  intro.finish()
  await nextTick()
}

async function play() {
  intro.start()
  const q = gsap.utils.selector(root.value)
  const sticker = q('.slot--target .slot__sticker')[0] as HTMLElement
  const photo = sticker.querySelector<HTMLElement>('.sticker__photo')!
  const loaded = photo.querySelector('img')!.decode().catch(() => {})
  // A phone that took long to start gets a quicker version.
  const late = performance.now() > 4000

  tl = gsap.timeline()
  tl.timeScale(late ? 1.5 : 1)
    .to(book.value, { scale: 1, duration: 0.6, ease: 'power2.inOut' }, 0)
    .to(q('.cover'), { rotationY: -180, duration: 0.6, ease: 'power2.inOut' }, 0)
  await Promise.all([tl, Promise.race([loaded, new Promise((r) => setTimeout(r, PHOTO_WAIT))])])
  if (left) return

  tl = gsap.timeline()
  tl.timeScale(skipped ? 3 : late ? 1.5 : 1)
    .fromTo(sticker, { scale: 1.4, y: '-18%', rotation: 9 }, { scale: 1, y: '0%', rotation: 0, duration: 0.3, ease: 'power3.in' }, 0)
    .fromTo(sticker, { opacity: 0 }, { opacity: 1, duration: 0.1 }, 0)
    // The page gives a little under the thumb.
    .to(book.value, { scale: 0.985, duration: 0.07, ease: 'power1.out' })
    .to(book.value, { scale: 1, duration: 0.16, ease: 'back.out(3)' })
  await tl
  if (left) return

  const heroImg = document.querySelector<HTMLImageElement>('.hero__media img')
  await enter(props.articles[index]!, photo, book.value!, [], {
    navigate: end,
    pace: skipped ? 2.2 : late ? 1.7 : 1.45,
    src: heroImg?.currentSrc,
    heroWait: HERO_WAIT,
  })
}

onMounted(async () => {
  try {
    if (playing.value && intro.active()) await play()
  } finally {
    // Whatever happened, the article and its headline must not stay waiting.
    if (!left) void end()
  }
})

onBeforeUnmount(() => {
  left = true
  tl?.kill()
  intro.finish()
})
</script>

<template>
  <div v-if="playing" ref="root" class="quick" aria-hidden="true" @pointerdown="skip">
    <div ref="book" class="quick__book" inert>
      <AlbumPage class="quick__page" :articles="items" :index="pageIndex" :issue="issue" :placed="stuck" :dragging="slug" :gold="pageIndex === 0 ? gold : null" />
      <AlbumCover class="quick__cover" :issue="issue" />
    </div>
  </div>
</template>

<style scoped>
.quick { display: none; }
html.has-intro .quick {
  position: fixed;
  inset: 0;
  z-index: 100;
  display: grid;
  place-items: center;
  overflow: hidden;
  background: #000;
  touch-action: none;
}
.quick__book {
  display: grid;
  grid-template: minmax(0, 1fr) / minmax(0, 1fr);
  width: min(92vw, 80svh * 0.82);
  height: min(80svh, 130vw);
  perspective: 1800px;
  transform: scale(0.66);
}
.quick__page, .quick__cover { grid-area: 1 / 1; }
.quick__page { border-radius: 3px; isolation: isolate; }
.quick :deep(.slot--target) { z-index: 2; }
.quick :deep(.slot--target .slot__sticker) { opacity: 0; }
</style>
