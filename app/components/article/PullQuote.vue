<script setup lang="ts">
import type { PullQuoteBlock } from '#shared/types/content'
defineProps<{ value: PullQuoteBlock }>()
</script>

<template>
  <figure class="chant">
    <FlagStripe :skew="-2" thickness="12px" class="chant__stripe" />
    <blockquote><p>{{ value.text }}</p></blockquote>
    <figcaption v-if="value.attribution">{{ value.attribution }}</figcaption>
  </figure>
</template>

<style scoped>
.chant {
  margin: var(--space-section) calc(50% - 50vw);
  padding: 0 var(--gutter);
  max-width: none;
}
.chant__stripe { width: min(220px, 40vw); margin-bottom: 28px; }
blockquote { margin: 0; max-width: 1200px; }
blockquote p {
  margin: 0;
  font: 900 clamp(2rem, 1rem + 5.2vw, 5.4rem) / 0.95 var(--font-display);
  font-stretch: 62%;
  text-transform: uppercase;
  color: var(--accent);
  text-wrap: balance;
}
blockquote p::before { content: '«'; }
blockquote p::after { content: '»'; }
figcaption {
  margin-top: 18px;
  font: 700 var(--step-0) / 1.2 var(--font-display);
  font-stretch: 125%;
}
</style>
