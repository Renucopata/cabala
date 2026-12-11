<script setup lang="ts">
/** A short burst of stadium paper when a page is complete. Decorative; removes itself. */
const emit = defineEmits<{ end: [] }>()
const COLORS = ['var(--c-red)', '#fff', 'var(--c-green-bright)']
// Spread by index rather than at random, so it looks the same every time.
const strips = Array.from({ length: 42 }, (_, i) => ({
  left: `${(i * 37) % 100}%`,
  background: COLORS[i % 3],
  width: `${6 + (i % 4) * 2}px`,
  height: `${16 + (i % 5) * 7}px`,
  animationDelay: `${((i * 7) % 12) * 0.06}s`,
  animationDuration: `${1.7 + (i % 6) * 0.18}s`,
  '--drift': `${((i * 13) % 80) - 40}px`,
  '--spin': `${i % 2 ? 540 : -620}deg`,
}))
let timer: ReturnType<typeof setTimeout> | undefined
onMounted(() => (timer = setTimeout(() => emit('end'), 3400)))
onBeforeUnmount(() => clearTimeout(timer))
</script>

<template>
  <div class="party">
    <i v-for="(s, i) in strips" :key="i" :style="s" aria-hidden="true" />
    <p role="status"><span>¡Página</span><span>completa!</span></p>
  </div>
</template>

<style scoped>
.party { position: absolute; inset: 0; z-index: 30; overflow: hidden; pointer-events: none; display: grid; place-items: center; }
.party i { position: absolute; top: -50px; animation: fall linear both; }
@keyframes fall { to { transform: translate(var(--drift), 110svh) rotate(var(--spin)) rotateX(700deg); } }
.party p {
  display: grid;
  margin: 0 0 var(--tray-h);
  padding: 18px 26px 16px;
  background: #000;
  text-transform: uppercase;
  font-family: var(--font-display);
  font-weight: 900;
  line-height: 0.86;
  animation: pop 3.2s var(--ease-flag) both;
}
.party span:first-child { font-size: clamp(2rem, 9vw, 4.5rem); font-stretch: 150%; }
.party span:last-child { font-size: clamp(3.3rem, 15.5vw, 7.6rem); font-stretch: 62%; color: var(--c-red); }
@keyframes pop { 0% { opacity: 0; transform: scale(0.7) rotate(-6deg); } 12%, 82% { opacity: 1; transform: rotate(-3deg); } 100% { opacity: 0; transform: rotate(-3deg) translateY(-20px); } }
</style>
