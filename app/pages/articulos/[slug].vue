<script setup lang="ts">
import type { Ad } from '#shared/types/ads'
import { adsFor } from '~/utils/ads'
import { PER_PAGE } from '~/utils/album'
import { nextArticle } from '~/utils/next-article'

// A fresh page instance per article, so hero motion and WebGL planes re-mount.
definePageMeta({ key: (route) => route.fullPath })

const route = useRoute()
const slug = computed(() => String(route.params.slug))
const { data: article, error } = await useArticle(slug)

if (error.value || !article.value) {
  // Anything but a real 404 is a failed load (a dropped connection, usually), and worth retrying.
  throw createError({ statusCode: error.value?.statusCode === 404 ? 404 : 503, message: 'No se pudo cargar el artículo', fatal: true })
}

const { data: issueArticles } = await useIssueArticles(computed(() => article.value?.issue?.number ?? 0))
const next = computed(() => (issueArticles.value ? nextArticle(issueArticles.value, slug.value) : null))
const root = ref<HTMLElement | null>(null)

// Articles take turns, so each one opens with a different sponsor.
const { data: ads } = await useIssueAds(article.value.issue?.number ?? 0)
const turn = { slug: slug.value, turn: Math.max(0, (article.value.issue?.order ?? 1) - 1) }
const inlineAds = adsFor(ads.value, 'article-inline', turn)
const boardAds = adsFor(ads.value, 'article-board', turn)
const goldAd = adsFor(ads.value, 'album-sticker')[0]
const { placed: goldPlaced } = usePlacedStickers(`${article.value.issue?.number ?? 0}:dorada`, goldAd ? [goldAd.id] : [])
const sheet = ref<Ad | null>(null)

// Reading an article sticks its sticker in the album, however the reader got here.
const issueSlugs = issueArticles.value?.map((a) => a.slug) ?? []
const { placed, place } = usePlacedStickers(article.value.issue?.number ?? 0, issueSlugs)
const albumPage = useAlbumPage()
onMounted(() => {
  const i = issueSlugs.indexOf(slug.value)
  if (i === -1) return
  place(slug.value)
  albumPage.value = Math.floor(i / PER_PAGE)
})

const photoUrl = usePhotoUrl()
const { siteUrl } = useRuntimeConfig().public

useSeoMeta({
  title: () => `${article.value!.title} | Revista Cábala`,
  description: () => article.value!.dek,
  ogTitle: () => article.value!.title,
  ogDescription: () => article.value!.dek,
  ogImage: () => absoluteUrl(photoUrl(article.value!.hero.url, 1280, 'jpeg'), siteUrl),
  ogType: 'article',
  twitterCard: 'summary_large_image',
})
</script>

<template>
  <article v-if="article" ref="root" :key="article.slug" :data-accent="article.layout.accent" class="article">
    <ArticleIntro :slug="article.slug" :articles="issueArticles ?? []" :issue="article.issue?.number ?? 0" :placed="placed" :gold="goldAd ? { ad: goldAd, placed: goldPlaced.length > 0 } : null" />
    <SiteHeader :issue="article.issue?.number" />
    <ArticleHero :article="article" data-fade-on-leave />
    <ArticleBody :article="article" :ads="inlineAds" data-fade-on-leave />
    <AdBoard v-if="boardAds.length" class="article__board" :ads="boardAds" placement="article-board" data-fade-on-leave @open="(ad) => (sheet = ad)" />
    <ArticleNext v-if="next" :article="next" :fade-root="root" />
    <AlbumBackLink v-if="issueSlugs.length" :stuck="placed.length" :total="issueSlugs.length" data-fade-on-leave />
    <AdSheet :ad="sheet" placement="article-board" @close="sheet = null" />
  </article>
</template>

<style scoped>
.article { padding-bottom: var(--space-section); }
.article__board { margin-top: var(--space-section); }
</style>
