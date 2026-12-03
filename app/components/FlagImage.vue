<script setup lang="ts">
import type { ImageRef } from '#shared/types/content'

const props = withDefaults(
  defineProps<{
    image: ImageRef
    strength?: number
    sizes?: string
    priority?: boolean
    objectPosition?: { x: number; y: number }
  }>(),
  { strength: 0.6, sizes: 'xs:100vw sm:100vw md:100vw lg:100vw xl:100vw', priority: false },
)

const wrap = ref<HTMLElement | null>(null)
const img = ref<HTMLImageElement | null>(null)
onMounted(() => (img.value = wrap.value?.querySelector('img') ?? null))

useFlagImage(img, { strength: props.strength, objectPosition: props.objectPosition })

const objectPositionCss = computed(() =>
  props.objectPosition ? `${props.objectPosition.x * 100}% ${props.objectPosition.y * 100}%` : '50% 50%',
)
</script>

<template>
  <div ref="wrap" class="flag-image">
    <NuxtImg
      :src="image.url"
      :alt="image.alt"
      :sizes="sizes"
      :style="{ objectPosition: objectPositionCss }"
      format="webp"
      :preload="priority"
      :fetchpriority="priority ? 'high' : 'auto'"
      :loading="priority ? 'eager' : 'lazy'"
    />
  </div>
</template>

<style scoped>
.flag-image, .flag-image :deep(img) { width: 100%; height: 100%; }
.flag-image :deep(img) { object-fit: cover; transition: opacity 0.4s; }
.flag-image :deep(img[data-gl='on']) { opacity: 0; }
</style>
