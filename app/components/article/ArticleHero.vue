<script setup lang="ts">
import type { Article } from '#shared/types/content'
import { splitHeadline } from '~/utils/headline'

const props = defineProps<{ article: Article }>()

const headline = computed(() => splitHeadline(props.article.title, props.article.layout.headlineLines))
const objectPosition = computed(() => props.article.hero.hotspot ?? { x: 0.5, y: 0.22 })
const heroEl = ref<HTMLElement | null>(null)
const titleEl = ref<HTMLElement | null>(null)
useHeadlineMotion(heroEl, titleEl)

const date = computed(() =>
  new Date(props.article.publishedAt).toLocaleDateString('es-BO', { day: 'numeric', month: 'long', year: 'numeric' }),
)
</script>

<template>
  <section ref="heroEl" class="hero" :class="`hero--${article.layout.hero}`">
    <div class="hero__media">
      <FlagImage :image="article.hero" :object-position="objectPosition" :strength="0.8" priority />
    </div>
    <FlagStripe v-if="article.layout.hero !== 'photo'" class="hero__stripe" />

    <div class="hero__text">
      <p class="hero__section">{{ article.section.name }}</p>
      <h1 ref="titleEl" class="hero__title">
        <span class="visually-hidden">{{ article.title }}</span>
        <span
          v-for="(line, i) in headline.lines"
          :key="i"
          aria-hidden="true"
          class="line"
          :class="i % 2 === 0 ? 'line--wide' : 'line--tall'"
          :style="{ '--chars': Math.max(line.length, 3) }"
        >{{ line }}</span>
      </h1>
      <p v-if="headline.rest" class="hero__rest">{{ headline.rest }}</p>
      <p class="hero__meta">
        <span v-if="article.author">Por {{ article.author.name }}</span>
        <time :datetime="article.publishedAt">{{ date }}</time>
      </p>
    </div>
  </section>
</template>

<style scoped>
.hero { position: relative; isolation: isolate; }

.hero__media {
  position: relative;
  height: min(86svh, 980px);
  overflow: hidden;
  background: #111;
}
.hero__media :deep(img) { width: 100%; height: 100%; object-fit: cover; }
.hero__media::after {
  content: '';
  position: absolute;
  inset: auto 0 0;
  height: 45%;
  background: linear-gradient(transparent, rgb(0 0 0 / 0.85));
  pointer-events: none;
}

.hero__stripe { position: relative; z-index: 1; margin-top: -12px; }

.hero__text {
  position: relative;
  z-index: 2;
  padding: 0 var(--gutter);
  max-width: 1400px;
  margin: calc(-1 * clamp(44px, 13vw, 170px)) auto 0;
}

.hero__section {
  display: inline-block;
  font: 800 var(--step--1) / 1 var(--font-display);
  font-stretch: 125%;
  color: var(--accent);
  text-decoration: none;
  margin-bottom: 10px;
}

/* Headline: each line is sized to fill the column by its own character count. */
.hero__title { container-type: inline-size; margin: 0; text-transform: uppercase; }
.line {
  display: block;
  font-family: var(--font-display);
  font-weight: 900;
  line-height: 0.84;
  letter-spacing: -0.01em;
  white-space: nowrap;
  font-size: min(calc(100cqi / (var(--chars) * var(--k))), var(--max));
}
.line--wide { font-stretch: var(--stretch, 150%); --k: 1.08; --max: 8.5rem; }
.line--tall { font-stretch: 55%; --k: 0.56; --max: 10rem; color: var(--accent); line-height: 0.8; }

.hero__rest {
  margin: 14px 0 0;
  max-width: 22ch;
  font: 700 var(--step-2) / 1.1 var(--font-display);
  font-stretch: 100%;
}
.hero__meta {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 18px;
  margin: 18px 0 0;
  font-size: var(--step--1);
  color: var(--c-ink-mute);
}

/* Split: photo on top, headline below on black. */
.hero--split .hero__media { height: min(62svh, 720px); }
.hero--split .hero__media::after { display: none; }
.hero--split .hero__text { margin-top: clamp(24px, 4vw, 48px); }

/* Photo-led: the picture leads, a compact condensed headline sits inside it. */
.hero--photo .hero__media { height: min(100svh, 1100px); }
.hero--photo .hero__text { margin-top: calc(-1 * clamp(150px, 40vw, 320px)); }
.hero--photo .line { --max: 4.75rem; }
.hero--photo .line--wide { font-stretch: 55%; --k: 0.5; }

/* Wide screens: portrait photos sit on the right, the headline runs in from the left. */
@media (min-width: 960px) {
  .hero--flag, .hero--split {
    display: grid;
    grid-template-columns: 44% 56%;
    grid-template-rows: min(100svh, 1000px);
  }
  .hero--flag .hero__media, .hero--split .hero__media {
    grid-column: 2;
    grid-row: 1;
    height: 100%;
  }
  .hero--flag .hero__media::after {
    inset: 0;
    height: auto;
    background: linear-gradient(90deg, #000 0%, transparent 30%), linear-gradient(transparent 60%, rgb(0 0 0 / 0.7));
  }
  .hero--flag .hero__text, .hero--split .hero__text {
    grid-column: 1 / -1;
    grid-row: 1;
    align-self: end;
    width: 100%;
    max-width: none;
    margin: 0;
    padding: 0 38% 9vh var(--gutter);
  }
  .hero--split .hero__text { grid-column: 1; align-self: center; padding: 0 var(--gutter); }
  .hero--flag .hero__stripe, .hero--split .hero__stripe {
    position: absolute;
    inset: auto 0 0;
    margin: 0;
  }
  .hero--photo .hero__text { padding-right: 45%; }
}
</style>
