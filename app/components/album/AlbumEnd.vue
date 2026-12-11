<template>
  <!-- Fills the right-hand side when the last spread has only one page of spaces. -->
  <div class="end" aria-hidden="true">
    <FlagStripe :skew="-19" thickness="34cqh" />
  </div>
</template>

<style scoped>
.end {
  container-type: size;
  position: relative;
  display: grid;
  align-content: center;
  overflow: hidden;
  background: radial-gradient(circle at 1px 1px, #0000001f 1px, transparent 1.3px) 0 0 / 7px 7px, #f3f4f1;
}
.end > * { transform-origin: center; margin: 0 -10%; }
</style>
