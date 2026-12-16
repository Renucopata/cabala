<script setup lang="ts">
import type { Accent, HeroLayout } from '#shared/types/content'
import { splitHeadline } from '~/utils/headline'

/** The top of the article as a phone shows it, redrawn on every keystroke. */
const props = defineProps<{ title: string; lines?: string[]; section: string; photo: string; hotspot?: { x: number; y: number }; hero: HeroLayout; accent: Accent }>()
const headline = computed(() => splitHeadline(props.title || 'Título del artículo', props.lines?.length ? props.lines : undefined))
const $img = useImage()
const src = computed(() => (!props.photo || /^(blob|data):/.test(props.photo) ? props.photo : $img(props.photo, { width: 640, format: 'webp', quality: 72 })))
</script>

<template>
  <div class="phone" :data-accent="accent">
    <div class="hero" :class="`hero--${hero}`">
      <div class="hero__media">
        <img v-if="src" :src="src" alt="" :style="{ objectPosition: `${(hotspot?.x ?? 0.5) * 100}% ${(hotspot?.y ?? 0.22) * 100}%` }">
      </div>
      <FlagStripe v-if="hero !== 'photo'" class="hero__stripe" thickness="18px" />
      <div class="hero__text">
        <p class="hero__section">{{ section || 'Sección' }}</p>
        <p class="hero__title">
          <span
            v-for="(line, i) in headline.lines"
            :key="i"
            class="line"
            :class="i % 2 === 0 ? 'line--wide' : 'line--tall'"
            :style="{ '--chars': Math.max(line.length, 3) }"
          >{{ line }}</span>
        </p>
        <p v-if="headline.rest" class="hero__rest">{{ headline.rest }}</p>
      </div>
    </div>
  </div>
</template>

<style scoped>
.phone { width: 100%; max-width: 300px; aspect-ratio: 9 / 17; margin: 0 auto; overflow: hidden; border: 8px solid #141614; border-radius: 28px; background: #000; color: #fff; }
.hero__media { position: relative; height: 330px; overflow: hidden; background: #222; }
.hero__media img { width: 100%; height: 100%; object-fit: cover; }
.hero__media::after { content: ''; position: absolute; inset: auto 0 0; height: 45%; background: linear-gradient(transparent, rgb(0 0 0 / 0.85)); }
.hero__stripe { position: relative; z-index: 1; margin-top: -8px; }
.hero__text { position: relative; z-index: 2; margin-top: -44px; padding: 0 14px; }
.hero__section { margin: 0 0 6px; font: 800 0.6875rem / 1 var(--font-display); font-stretch: 125%; color: var(--accent); }
.hero__title { container-type: inline-size; margin: 0; text-transform: uppercase; }
.line { display: block; font-family: var(--font-display); font-weight: 900; line-height: 0.84; white-space: nowrap; font-size: min(calc(100cqi / (var(--chars) * var(--k))), var(--max)); }
.line--wide { font-stretch: 150%; --k: 1.2; --max: 3rem; }
.line--tall { font-stretch: 55%; --k: 0.56; --max: 3.75rem; color: var(--accent); line-height: 0.8; }
.hero__rest { margin: 8px 0 0; font: 700 0.875rem / 1.1 var(--font-display); }
.hero--split .hero__media { height: 250px; }
.hero--split .hero__media::after { display: none; }
.hero--split .hero__text { margin-top: 16px; }
.hero--photo .hero__media { height: 420px; }
.hero--photo .hero__text { margin-top: -150px; }
.hero--photo .line--wide { font-stretch: 55%; --k: 0.5; }
</style>
