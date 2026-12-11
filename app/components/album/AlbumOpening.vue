<script setup lang="ts">
import type { Issue } from '#shared/types/content'
import { stickerTitle } from '~/utils/album'

/** The left-hand page that opens the album on wide screens: the issue and its index. */
const props = defineProps<{ issue: Issue; placed: string[] }>()
const month = computed(() => {
  const s = new Date(`${props.issue.date}T12:00:00`).toLocaleDateString('es-BO', { month: 'long', year: 'numeric' })
  return s.charAt(0).toUpperCase() + s.slice(1)
})
</script>

<template>
  <section class="opening" aria-label="Índice de la edición">
    <p class="opening__month">{{ month }}</p>
    <p class="opening__num" aria-hidden="true">{{ issue.number }}</p>
    <ol class="opening__index" :class="{ 'opening__index--long': issue.articles.length > 5 }">
      <li v-for="(a, i) in issue.articles" :key="a.slug" :class="{ done: placed.includes(a.slug) }">
        <b>{{ i + 1 }}</b><span>{{ stickerTitle(a) }}</span><small>{{ a.section.name }}</small>
      </li>
    </ol>
    <FlagStripe class="opening__stripe" :skew="-3" thickness="clamp(14px, 4cqh, 26px)" />
  </section>
</template>

<style scoped>
.opening {
  container-type: size;
  position: relative;
  overflow: hidden;
  background: radial-gradient(circle at 1px 1px, #0000001f 1px, transparent 1.3px) 0 0 / 7px 7px, #f3f4f1;
  color: #000;
}
.opening__month { margin: 0; padding: 5cqh 6cqw 0; font: 800 clamp(0.875rem, 4cqh, 1.5rem) / 1 var(--font-display); font-stretch: 125%; }
.opening__num { margin: 2.5cqh 0 0 5cqw; font: 900 min(40cqh, 42cqw) / 0.78 var(--font-display); font-stretch: 75%; letter-spacing: -0.03em; color: var(--c-green); }
.opening__index {
  position: absolute;
  inset: auto 6cqw 14cqh;
  margin: 0;
  padding: 0;
  list-style: none;
  font-size: clamp(0.75rem, 3.1cqh, 1.0625rem);
  line-height: 1.2;
}
.opening__index li { display: grid; grid-template-columns: 1.6em 1fr auto; gap: 0.4em; padding: 0.42em 0; border-top: 1px solid #00000038; break-inside: avoid; }
.opening__index span { font-weight: 700; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.opening__index small { font-size: 0.9em; }
.opening__index .done b { position: relative; color: transparent; }
.opening__index .done b::after { content: '✓'; position: absolute; left: 0; color: var(--c-green); }
.opening__index--long { columns: 2; column-gap: 5cqw; font-size: clamp(0.625rem, 2.2cqh, 0.9375rem); }
.opening__index--long small { display: none; }
.opening__index--long li { padding: 0.25em 0; }
.opening__stripe { position: absolute; inset: auto -2% 2cqh; }
</style>
