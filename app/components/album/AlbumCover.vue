<script setup lang="ts">
/** The album's front cover, hinged on its left edge. Rotating it past 90° shows the inside. */
defineProps<{ issue: number }>()
</script>

<template>
  <div class="cover">
    <div class="cover__face cover__front">
      <div class="cover__flag"><i /><i><b>Álbum</b></i><i /></div>
      <CabalaLogo class="cover__logo" />
      <p class="cover__num">{{ issue }}</p>
    </div>
    <div class="cover__face cover__back"><FlagStripe :skew="-19" thickness="34cqh" /></div>
  </div>
</template>

<style scoped>
.cover { position: relative; transform-style: preserve-3d; transform-origin: 0 50%; }
.cover__face {
  container-type: size;
  position: absolute;
  inset: 0;
  overflow: hidden;
  border-radius: 2px 5px 5px 2px;
  backface-visibility: hidden;
  -webkit-backface-visibility: hidden;
}
.cover__front { background: #0d0d0d; box-shadow: inset 0 0 0 1.5px #ffffff3d; }
/* The spine: a pressed line along the hinge. */
.cover__front::after {
  content: '';
  position: absolute;
  inset: 0;
  background: linear-gradient(90deg, rgb(255 255 255 / 0.16), transparent 2.5%, rgb(0 0 0 / 0.5) 4.5%, rgb(255 255 255 / 0.12) 5.5%, transparent 8%);
}
.cover__flag {
  position: absolute;
  inset: 39cqh -10% auto;
  display: grid;
  grid-template-rows: repeat(3, 12cqh);
  transform: skewY(-12deg);
}
.cover__flag i { display: grid; place-items: center; font-style: normal; }
.cover__flag i:nth-child(1) { background: var(--c-red); }
.cover__flag i:nth-child(2) { background: #fff; }
.cover__flag i:nth-child(3) { background: var(--c-green); }
.cover__flag b { font: 900 min(17cqw, 13.5cqh) / 1 var(--font-display); font-stretch: 150%; text-transform: uppercase; color: #000; }
.cover__logo { position: absolute; top: 7cqw; left: 22cqw; width: 56cqw; }
.cover__num {
  position: absolute;
  right: 6cqw;
  bottom: 4cqh;
  margin: 0;
  font: 900 min(25cqh, 34cqw) / 0.76 var(--font-display);
  font-stretch: 60%;
  color: #fff;
}
.cover__back { background: #f3f4f1; display: grid; align-content: center; transform: rotateY(180deg); border-radius: 5px 2px 2px 5px; }
.cover__back > * { margin: 0 -10%; transform-origin: center; }
</style>
