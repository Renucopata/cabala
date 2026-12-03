<script setup lang="ts">
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import type { ArticleSummary } from '#shared/types/content'
import { splitHeadline } from '~/utils/headline'

const props = defineProps<{ article: ArticleSummary; fadeRoot?: HTMLElement | null }>()

const root = ref<HTMLElement | null>(null)
const media = ref<HTMLElement | null>(null)
const headline = computed(() => splitHeadline(props.article.title, props.article.layout.headlineLines))
const href = computed(() => `/articulos/${props.article.slug}`)
const issueLabel = computed(() => (props.article.issue ? `Sigue en el #${props.article.issue.number}` : 'Sigue leyendo'))

const { goTo } = usePageTransition()
const open = () => goTo(href.value, media.value, props.fadeRoot ?? null)

let ctx: gsap.Context | null = null
onMounted(() => {
  if (!root.value || matchMedia('(prefers-reduced-motion: reduce)').matches) return
  gsap.registerPlugin(ScrollTrigger)
  ctx = gsap.context(() => {
    // The next flag is raised as it scrolls into view.
    gsap.fromTo(
      media.value,
      { yPercent: 28, clipPath: 'inset(45% 0% 0% 0%)' },
      { yPercent: 0, clipPath: 'inset(0% 0% 0% 0%)', ease: 'none', scrollTrigger: { trigger: root.value, start: 'top bottom', end: 'top 25%', scrub: true } },
    )
  }, root.value)
})
onBeforeUnmount(() => ctx?.revert())
</script>

<template>
  <section ref="root" class="next" :data-accent="article.layout.accent" aria-labelledby="next-title">
    <div data-fade-on-leave>
      <FlagStripe :skew="-2" />
      <p class="next__label">{{ issueLabel }}</p>
    </div>
    <a :href="href" class="next__link" @click.prevent="open">
      <div ref="media" class="next__media">
        <FlagImage :image="article.hero" :strength="0.45" :object-position="article.hero.hotspot ?? { x: 0.5, y: 0.22 }" sizes="xs:100vw md:100vw lg:100vw" />
      </div>
      <div class="next__text" data-fade-on-leave>
        <p class="next__section">{{ article.section.name }}</p>
        <h2 id="next-title" class="next__title">
          <span class="visually-hidden">{{ article.title }}</span>
          <span
            v-for="(line, i) in headline.lines"
            :key="i"
            aria-hidden="true"
            class="line"
            :class="i % 2 === 0 ? 'line--wide' : 'line--tall'"
            :style="{ '--chars': Math.max(line.length, 3) }"
          >{{ line }}</span>
        </h2>
        <span class="next__cta">Leer artículo</span>
      </div>
    </a>
  </section>
</template>

<style scoped>
.next { margin-top: var(--space-section); }
.next__label {
  margin: 18px var(--gutter) 22px;
  font: 800 var(--step-1) / 1 var(--font-display);
  font-stretch: 125%;
}
.next__link { display: block; position: relative; color: inherit; text-decoration: none; }
.next__media { height: min(78svh, 860px); overflow: hidden; background: #111; }
html.gl-on .next__media { background: transparent; }
.next__text {
  position: relative;
  margin-top: calc(-1 * clamp(80px, 22vw, 220px));
  padding: 0 var(--gutter);
  max-width: 1400px;
}
.next__section {
  margin: 0 0 8px;
  font: 800 var(--step--1) / 1 var(--font-display);
  font-stretch: 125%;
  color: var(--accent);
}
.next__title { container-type: inline-size; margin: 0; text-transform: uppercase; }
.line {
  display: block;
  font-family: var(--font-display);
  font-weight: 900;
  line-height: 0.84;
  white-space: nowrap;
  font-size: min(calc(100cqi / (var(--chars) * var(--k))), var(--max));
}
.line--wide { font-stretch: 150%; --k: 1.08; --max: 6.5rem; }
.line--tall { font-stretch: 55%; --k: 0.56; --max: 8rem; color: var(--accent); }
.next__cta {
  display: inline-block;
  margin-top: 22px;
  padding: 12px 18px 11px;
  font: 800 var(--step-0) / 1 var(--font-display);
  font-stretch: 120%;
  background: var(--c-white);
  color: var(--c-black);
}
.next__link:hover .next__cta, .next__link:focus-visible .next__cta { background: var(--accent); color: var(--c-black); }

@media (min-width: 960px) {
  .next__link { display: grid; grid-template-columns: 44% 56%; align-items: center; }
  .next__media { grid-column: 2; grid-row: 1; height: min(92svh, 940px); }
  .next__text { grid-column: 1 / -1; grid-row: 1; margin: 0; padding: 0 40% 0 var(--gutter); max-width: none; }
}
</style>
