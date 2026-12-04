<script setup lang="ts">
import gsap from 'gsap'
import { BALL_BOX, BALL_PATH, LETTERS, LOGO_VIEWBOX } from '~/brand/logo-paths'

/**
 * First-visit intro (spec §13): the ball bounces while it fills, the letters
 * land, a line draws a magazine around the logo, the cover fills with the
 * article's photo and then opens into the hero photo underneath.
 */
const intro = useIntro()
const visible = ref(true)
const root = ref<HTMLElement | null>(null)
const rig = ref<HTMLElement | null>(null)
const logo = ref<SVGSVGElement | null>(null)
const cover = ref<HTMLElement | null>(null)
const photo = ref<HTMLImageElement | null>(null)

// Liquid layers: a wavy-topped band, wider than the ball so it can slide sideways.
const WAVE = 70
const liquidPath = (() => {
  const x0 = BALL_BOX.minX - WAVE * 2, x1 = BALL_BOX.maxX + WAVE * 2
  let d = `M ${x0} 0`
  for (let x = x0, i = 0; x < x1; x += WAVE / 2, i++) d += ` Q ${x + WAVE / 4} ${i % 2 ? 7 : -7} ${x + WAVE / 2} 0`
  return `${d} L ${x1} 400 L ${x0} 400 Z`
})()
const EMPTY_Y = BALL_BOX.maxY + 10
const FULL_Y = BALL_BOX.minY - 12
const LIQUIDS = ['#19a463', '#e3262e', '#ffffff']
const ballOrigin = `${(BALL_BOX.minX + BALL_BOX.maxX) / 2} ${BALL_BOX.maxY}`

let tl: gsap.core.Timeline | null = null
// Choreography is written at a comfortable pace and played 1.4x (~3.6 s); a tap plays it 3.5x faster still.
const SPEED = 1.4
const skip = () => tl?.timeScale(SPEED * 3.5)
const blockScroll = (e: Event) => e.preventDefault()

function end() {
  window.removeEventListener('wheel', blockScroll)
  window.removeEventListener('keydown', blockScroll)
  intro.finish()
  visible.value = false
}

onMounted(() => {
  if (!intro.active() || !root.value) { visible.value = false; intro.finish(); return }
  root.value.style.animation = 'none' // cancel the no-JS failsafe
  window.scrollTo(0, 0)
  window.addEventListener('wheel', blockScroll, { passive: false })
  window.addEventListener('keydown', blockScroll)

  const startedAt = performance.now()
  const heroImg = document.querySelector<HTMLImageElement>('.hero__media img')
  if (heroImg && photo.value) {
    photo.value.src = heroImg.currentSrc || heroImg.src
    photo.value.style.objectPosition = getComputedStyle(heroImg).objectPosition
  }
  // Hold the cover until its photo is decoded, but never past 5 s in total.
  const photoReady = Promise.race([
    photo.value?.decode().catch(() => {}) ?? Promise.resolve(),
    new Promise((r) => setTimeout(r, Math.max(0, 5000 - (performance.now() - startedAt) - 1500))),
  ])

  const vw = innerWidth, vh = innerHeight
  const cw = Math.min(vw * 0.64, vh * 0.56 * 0.75, 360), ch = (cw * 4) / 3
  const cx = vw / 2, cy = vh / 2
  const box = { width: `${cw}px`, height: `${ch}px`, left: `${cx - cw / 2}px`, top: `${cy - ch / 2}px` }
  Object.assign(cover.value!.style, box)
  root.value.querySelectorAll<HTMLElement>('.intro__page').forEach((p) => Object.assign(p.style, box))
  rig.value!.style.transformOrigin = `${cx}px ${cy}px`
  const mastW = cw * 0.56
  const ratio = 312 / 525

  const q = gsap.utils.selector(root.value)
  const ball = q('.intro__ball')
  tl = gsap.timeline({ onComplete: end })
  tl.timeScale(SPEED)
  if (import.meta.dev) (window as unknown as { __intro: gsap.core.Timeline }).__intro = tl

  // 1. The ball hops and bounces three times, filling with colour.
  tl.addLabel('ball')
    .to(ball, { scaleX: 1.12, scaleY: 0.84, svgOrigin: ballOrigin, duration: 0.14, ease: 'power1.out' })
    .to(ball, { y: -150, scaleX: 0.94, scaleY: 1.08, duration: 0.3, ease: 'power2.out' })
    .to(ball, { y: 0, scaleX: 1, scaleY: 1, duration: 0.26, ease: 'power2.in' })
    .to(ball, { scaleX: 1.16, scaleY: 0.8, duration: 0.07, yoyo: true, repeat: 1, ease: 'power1.out' })
    .to(ball, { y: -64, duration: 0.2, ease: 'power2.out' })
    .to(ball, { y: 0, duration: 0.18, ease: 'power2.in' })
    .to(ball, { scaleX: 1.08, scaleY: 0.9, duration: 0.05, yoyo: true, repeat: 1 })
    .to(ball, { y: -18, duration: 0.1, ease: 'power2.out' })
    .to(ball, { y: 0, duration: 0.1, ease: 'power2.in' })
    .addLabel('ballEnd')
  q('.intro__liquid').forEach((el, i) => {
    tl!.fromTo(el, { y: EMPTY_Y }, { y: FULL_Y, duration: 1.15 - i * 0.12, ease: 'power1.inOut' }, `ball+=${0.1 + i * 0.16}`)
  })
  tl.fromTo(q('.intro__wave'), { x: 0 }, { x: -WAVE, duration: 0.7, ease: 'none', repeat: 3 }, 'ball')
  tl.to(q('.intro__ball-line'), { opacity: 0, duration: 0.3 }, 'ballEnd-=0.2')

  // 2. The letters land one by one.
  tl.fromTo(q('.intro__letter'),
    { y: 70, scaleY: 0.2, opacity: 0, transformOrigin: '50% 100%' },
    { y: 0, scaleY: 1, opacity: 1, duration: 0.5, ease: 'back.out(2.2)', stagger: 0.06 }, 'ballEnd-=0.12')
    .addLabel('mag', '>+0.1')

  // 3. A line draws the magazine; the logo becomes its masthead; it gains pages, a tilt and the photo.
  tl.to(logo.value, { width: mastW, left: cx, top: cy - ch / 2 + cw * 0.07 + (mastW * ratio) / 2, duration: 0.7, ease: 'power3.inOut' }, 'mag')
    .fromTo(q('.intro__frame rect'), { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.8, ease: 'power2.inOut' }, 'mag')
    .fromTo(q('.intro__page'), { opacity: 0, x: 0, y: 0 }, { opacity: 1, x: (i) => 7 + i * 7, y: (i) => 5 + i * 5, duration: 0.5, ease: 'power2.out', stagger: 0.05 }, 'mag+=0.55')
    .to(rig.value, { rotationY: -16, rotationX: 7, transformPerspective: 1100, duration: 0.7, ease: 'power2.out' }, 'mag+=0.5')
    .addLabel('photo', 'mag+=0.65')
    .call(() => { tl!.pause(); photoReady.then(() => tl!.play()) }, [], 'photo')
    .fromTo(photo.value, { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.65, ease: 'power3.out' }, 'photo')
    .to(q('.intro__shade'), { opacity: 1, duration: 0.5 }, 'photo')
    .addLabel('open', 'photo+=0.8')

  // 4. It opens into the photo: the cover grows onto the hero photo, the logo flies to the header.
  const heroRect = () => document.querySelector('.hero__media')?.getBoundingClientRect() ?? null
  const headerRect = () => document.querySelector('.site-header .logo img')?.getBoundingClientRect() ?? null
  tl.to(rig.value, { rotationY: 0, rotationX: 0, duration: 0.45, ease: 'power2.inOut' }, 'open')
    .to(q('.intro__page, .intro__frame'), { opacity: 0, duration: 0.3 }, 'open')
    .to(cover.value, {
      left: () => heroRect()?.left ?? cx - cw / 2,
      top: () => heroRect()?.top ?? cy - ch / 2,
      width: () => heroRect()?.width ?? cw,
      height: () => heroRect()?.height ?? ch,
      opacity: () => (heroRect() ? 1 : 0),
      duration: 0.9, ease: 'power3.inOut',
    }, 'open+=0.25')
    .to(q('.intro__shade'), { opacity: 0, duration: 0.6 }, 'open+=0.4')
    .to(logo.value, {
      width: () => headerRect()?.width ?? mastW,
      left: () => { const r = headerRect(); return r ? r.left + r.width / 2 : cx },
      top: () => { const r = headerRect(); return r ? r.top + r.height / 2 : cy },
      duration: 0.9, ease: 'power3.inOut',
    }, 'open+=0.25')
    .to(q('.intro__bg'), { opacity: 0, duration: 0.6, ease: 'power1.in' }, 'open+=0.55')
    .to(root.value, { opacity: 0, duration: 0.25 }, '>-0.05')
})

onBeforeUnmount(() => { tl?.kill(); window.removeEventListener('wheel', blockScroll); window.removeEventListener('keydown', blockScroll) })
</script>

<template>
  <div v-if="visible" ref="root" class="intro" aria-hidden="true" @pointerdown="skip">
    <div class="intro__bg" />
    <div ref="rig" class="intro__rig">
      <div class="intro__page" />
      <div class="intro__page" />
      <div ref="cover" class="intro__cover">
        <img ref="photo" class="intro__photo" alt="">
        <div class="intro__shade" />
        <svg class="intro__frame" viewBox="0 0 300 400" preserveAspectRatio="none">
          <rect x="1.5" y="1.5" width="297" height="397" pathLength="1" />
        </svg>
      </div>
      <svg ref="logo" class="intro__logo" :viewBox="LOGO_VIEWBOX">
        <defs>
          <clipPath id="intro-ball"><path :d="BALL_PATH" clip-rule="evenodd" /></clipPath>
          <clipPath v-for="(l, i) in LETTERS" :id="`intro-l${i}`" :key="i">
            <rect :x="l.x0" y="0" :width="l.x1 - l.x0" height="312" />
          </clipPath>
        </defs>
        <g class="intro__ball">
          <g clip-path="url(#intro-ball)">
            <g v-for="(c, i) in LIQUIDS" :key="c" class="intro__liquid" :transform="`translate(0 ${EMPTY_Y})`">
              <path class="intro__wave" :d="liquidPath" :fill="c" :style="{ opacity: i === 2 ? 1 : 0.95 }" />
            </g>
          </g>
          <path class="intro__ball-line" :d="BALL_PATH" fill="none" stroke="#fff" stroke-width="2.5" />
        </g>
        <g v-for="(l, i) in LETTERS" :key="i" class="intro__letter">
          <path :d="l.d" :clip-path="`url(#intro-l${i})`" fill="#fff" fill-rule="evenodd" />
        </g>
      </svg>
    </div>
  </div>
</template>

<style scoped>
.intro {
  display: none;
  position: fixed;
  inset: 0;
  z-index: 100;
  overflow: hidden;
  touch-action: none;
  cursor: pointer;
}
.intro__bg { position: absolute; inset: 0; background: var(--c-black); }
.intro__rig { position: absolute; inset: 0; transform-style: preserve-3d; perspective: none; }
.intro__cover, .intro__page {
  position: absolute;
  left: 50%; top: 50%;
  width: 0; height: 0;
}
.intro__page {
  opacity: 0;
  background: #d9d4c8;
}
.intro__cover { overflow: hidden; }
.intro__photo {
  position: absolute; inset: 0;
  width: 100%; height: 100%;
  object-fit: cover;
  clip-path: inset(100% 0 0 0);
}
.intro__photo:not([src]) { visibility: hidden; }
.intro__shade {
  position: absolute; inset: 0; opacity: 0;
  background: linear-gradient(rgb(0 0 0 / 0.75), transparent 38%);
}
.intro__frame { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; }
.intro__frame rect { fill: none; stroke: var(--c-white); stroke-width: 3; vector-effect: non-scaling-stroke; stroke-dasharray: 1; stroke-dashoffset: 1; }
.intro__logo {
  position: absolute;
  left: 50%; top: 50%;
  width: min(62vw, 320px);
  translate: -50% -50%;
  overflow: visible;
}
.intro__letter { opacity: 0; }
</style>

<style>
/* Unscoped: the switch lives on <html>, set by the inline head script before first paint. */
html.has-intro .intro {
  display: block;
  /* If JavaScript never runs, get out of the way. */
  animation: intro-failsafe 0.3s 6s forwards;
}
@keyframes intro-failsafe { to { opacity: 0; visibility: hidden; } }
</style>
