<script setup lang="ts">
import { BALL_BOX, BALL_PATH, LETTERS, LOGO_VIEWBOX } from '~/brand/logo-paths'
import { BALL_EMPTY_Y, LIQUIDS, liquidPath } from '~/utils/intro-ball'

/**
 * What the full intro draws around the real album: the night, the bouncing
 * logo, the outline that becomes the cover, and a layer that catches taps.
 * The choreography is in useAlbumIntro.
 */
const emit = defineEmits<{ skip: [] }>()
const wave = liquidPath(BALL_BOX)
</script>

<template>
  <div class="intro" aria-hidden="true">
    <div class="intro__bg" />
    <svg class="intro__frame">
      <rect width="100%" height="100%" pathLength="1" />
    </svg>
    <svg class="intro__logo" :viewBox="LOGO_VIEWBOX">
      <defs>
        <clipPath id="intro-ball"><path :d="BALL_PATH" clip-rule="evenodd" /></clipPath>
        <clipPath v-for="(l, i) in LETTERS" :id="`intro-l${i}`" :key="i">
          <rect :x="l.x0" y="0" :width="l.x1 - l.x0" height="312" />
        </clipPath>
      </defs>
      <g class="intro__ball">
        <g clip-path="url(#intro-ball)">
          <g v-for="c in LIQUIDS" :key="c" class="intro__liquid" :transform="`translate(0 ${BALL_EMPTY_Y})`">
            <path class="intro__wave" :d="wave" :fill="c" />
          </g>
        </g>
        <path class="intro__ball-line" :d="BALL_PATH" fill="none" stroke="#fff" stroke-width="2.5" />
      </g>
      <g v-for="(l, i) in LETTERS" :key="i" class="intro__letter">
        <path :d="l.d" :clip-path="`url(#intro-l${i})`" fill="#fff" fill-rule="evenodd" />
      </g>
    </svg>
    <div class="intro__tap" @pointerdown="emit('skip')" />
  </div>
</template>

<style scoped>
.intro { display: none; }
html.has-intro .intro { display: contents; }
.intro__bg, .intro__tap { position: fixed; inset: 0; }
/* The album itself sits at z-index 5 while the intro plays (see pages/index.vue). */
.intro__bg { z-index: 4; background: var(--c-black); }
.intro__tap { z-index: 60; touch-action: none; cursor: pointer; }
.intro__frame, .intro__logo { position: fixed; z-index: 6; overflow: visible; }
.intro__frame rect { fill: none; stroke: #fff; stroke-width: 3; stroke-dasharray: 1; stroke-dashoffset: 1; }
.intro__logo { left: 50%; top: 50%; width: min(62vw, 320px); translate: -50% -50%; }
.intro__letter { opacity: 0; }
</style>
