<script setup lang="ts">
const route = useRoute()
const slug = computed(() => String(route.params.slug))
const { data: article, error } = await useArticle(slug)

if (error.value || !article.value) {
  throw createError({ statusCode: 404, message: 'Artículo no encontrado', fatal: true })
}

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
  <article v-if="article" :data-accent="article.layout.accent" class="article">
    <SiteHeader :issue="article.issue?.number" />
    <ArticleHero :article="article" />
    <ArticleBody :article="article" />
  </article>
</template>

<style scoped>
.article { padding-bottom: var(--space-section); }
</style>
