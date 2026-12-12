<script setup lang="ts">
import { PortableText, type PortableTextComponents } from '@portabletext/vue'
import type { Ad } from '#shared/types/ads'
import type { Article } from '#shared/types/content'
import { adSegments } from '~/utils/ads'
import PullQuote from './PullQuote.vue'
import ArticleFigure from './ArticleFigure.vue'
import ArticleVideo from './ArticleVideo.vue'

const props = defineProps<{ article: Article; ads?: Ad[] }>()
/** The text in pieces, with one ad between each two. */
const segments = computed(() => adSegments(props.article.body, props.ads?.length ?? 0))

const components: PortableTextComponents = {
  types: {
    pullQuote: ({ value }: any) => h(PullQuote, { value }),
    figure: ({ value }: any) => h(ArticleFigure, { value }),
    video: ({ value }: any) => h(ArticleVideo, { value }),
  },
  marks: {
    link: ({ value }: any, { slots }: any) =>
      h('a', { href: value?.href, target: '_blank', rel: 'noopener' }, slots.default?.()),
  },
}
</script>

<template>
  <div class="body">
    <template v-for="(blocks, i) in segments" :key="i">
      <AdUnit v-if="i > 0" :ad="ads![i - 1]!" placement="article-inline" class="body__ad" />
      <PortableText :value="blocks as any" :components="components" />
    </template>
    <footer v-if="article.author" class="byline">
      <p class="byline__name">{{ article.author.name }}</p>
      <p v-if="article.author.role" class="byline__role">{{ article.author.role }}</p>
    </footer>
  </div>
</template>

<style scoped>
.body {
  max-width: calc(var(--measure) + 2 * var(--gutter));
  margin: clamp(48px, 8vw, 96px) auto 0;
  padding: 0 var(--gutter);
  color: var(--c-ink-soft);
}
.body > :deep(p) { margin: 0 0 1.25em; }
.body__ad { margin: clamp(36px, 7vw, 56px) 0; }
.body > :deep(p:first-child) {
  font-size: var(--step-1);
  line-height: 1.55;
  color: var(--c-white);
}
.body :deep(h2), .body :deep(h3) {
  margin: 2em 0 0.6em;
  font-family: var(--font-display);
  font-weight: 900;
  font-stretch: 120%;
  line-height: 1;
  color: var(--c-white);
}
.body :deep(h2) { font-size: var(--step-2); }
.body :deep(h3) { font-size: var(--step-1); }
.body :deep(strong) { color: var(--c-white); }
.body > :deep(:not(.ad) a), .body > :deep(a) { text-decoration-color: var(--accent); text-underline-offset: 3px; }

.byline { margin-top: 56px; padding-top: 20px; border-top: 2px solid var(--c-line); }
.byline p { margin: 0; }
.byline__name { font: 800 var(--step-1) / 1.2 var(--font-display); font-stretch: 125%; color: var(--c-white); }
.byline__role { font-size: var(--step--1); color: var(--c-ink-mute); }
</style>
