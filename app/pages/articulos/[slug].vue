<script setup lang="ts">
import { nextArticle } from '~/utils/next-article'

// A fresh page instance per article, so hero motion and WebGL planes re-mount.
definePageMeta({ key: (route) => route.fullPath })

const route = useRoute()
const slug = computed(() => String(route.params.slug))
const { data: article, error } = await useArticle(slug)

if (error.value || !article.value) {
  throw createError({ statusCode: 404, message: 'Artículo no encontrado', fatal: true })
}

const { data: issueArticles } = await useIssueArticles(computed(() => article.value?.issue?.number ?? 0))
const next = computed(() => (issueArticles.value ? nextArticle(issueArticles.value, slug.value) : null))
const root = ref<HTMLElement | null>(null)

useSeoMeta({
  title: () => `${article.value!.title} | Revista Cábala`,
  description: () => article.value!.dek,
  ogTitle: () => article.value!.title,
  ogDescription: () => article.value!.dek,
  ogImage: () => article.value!.hero.url,
  ogType: 'article',
  twitterCard: 'summary_large_image',
})
</script>

<template>
  <article v-if="article" ref="root" :key="article.slug" :data-accent="article.layout.accent" class="article">
    <SiteHeader :issue="article.issue?.number" />
    <ArticleHero :article="article" data-fade-on-leave />
    <ArticleBody :article="article" data-fade-on-leave />
    <ArticleNext v-if="next" :article="next" :fade-root="root" />
  </article>
</template>

<style scoped>
.article { padding-bottom: var(--space-section); }
</style>
