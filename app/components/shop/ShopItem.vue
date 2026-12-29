<script setup lang="ts">
import type { OrderLine, Product } from '#shared/types/shop'
import { bs } from '~/utils/shop'

/** One product, on the same printed paper as the album. */
const props = defineProps<{ product: Product; order: OrderLine[] }>()
const emit = defineEmits<{ change: [Pick<OrderLine, 'id' | 'option'>, number] }>()

const choice = ref(props.product.option?.values[0])
const item = computed(() => ({ id: props.product.id, ...(choice.value ? { option: choice.value } : {}) }))
const qty = computed(() => props.order.find((l) => l.id === props.product.id && l.option === choice.value)?.qty ?? 0)
</script>

<template>
  <article class="item">
    <div class="item__pic">
      <NuxtImg v-if="product.photo" :src="product.photo.url" :alt="product.photo.alt" width="640" height="640" format="webp" loading="lazy" />
      <ShopArt v-else :art="product.art" :tint="choice" />
    </div>
    <div class="item__text">
      <h2>{{ product.name }}</h2>
      <p class="item__about">{{ product.description }}</p>
      <fieldset v-if="product.option" class="item__options">
        <legend>{{ product.option.label }}</legend>
        <label v-for="v in product.option.values" :key="v"><input v-model="choice" type="radio" :name="`opcion-${product.id}`" :value="v"><span>{{ v }}</span></label>
      </fieldset>
      <div class="item__buy">
        <p class="item__price">{{ product.price === null ? 'A consultar' : bs(product.price) }}</p>
        <ShopStepper v-if="qty" :qty="qty" :name="product.name" class="item__qty" @change="emit('change', item, $event)" />
        <button v-else type="button" class="item__add" @click="emit('change', item, 1)">Agregar<span class="visually-hidden"> {{ product.name }}</span></button>
      </div>
    </div>
  </article>
</template>

<style scoped>
.item { display: grid; grid-template-rows: auto 1fr; background: #0f0f0f; }
.item__pic {
  position: relative;
  aspect-ratio: 1 / 0.86;
  overflow: hidden;
  background: radial-gradient(circle at 1px 1px, #0000001f 1px, transparent 1.3px) 0 0 / 7px 7px, #f3f4f1;
}
.item__pic > * { width: 100%; height: 100%; object-fit: cover; padding: 3%; transition: transform 0.4s cubic-bezier(0.2, 0.9, 0.3, 1.3); }
.item:hover .item__pic > * { transform: scale(1.05) rotate(-1.5deg); }
.item__text { display: grid; grid-template-rows: auto auto 1fr auto; gap: 10px; padding: 18px 16px 16px; }
.item h2 { margin: 0; font: 900 1.375rem / 1.05 var(--font-display); font-stretch: 98%; text-wrap: balance; }
.item__about { margin: 0; font-size: 1rem; line-height: 1.45; color: var(--c-ink-soft); }
.item__options { display: flex; flex-wrap: wrap; align-content: start; gap: 8px; margin: 4px 0 0; padding: 0; border: 0; }
.item__options legend { padding: 0 0 8px; font-size: var(--step--1); line-height: 1; color: var(--c-ink-soft); }
.item__options label { position: relative; cursor: pointer; }
.item__options input { position: absolute; inset: 0; opacity: 0; cursor: pointer; }
.item__options span { display: block; min-width: 46px; padding: 13px 12px 12px; border: 2px solid #ffffff70; font: 800 0.9375rem / 1 var(--font-display); text-align: center; }
.item__options label:hover span { border-color: #fff; }
.item__options input:checked + span { background: #fff; border-color: #fff; color: #000; }
.item__options input:focus-visible + span { outline: 3px solid var(--accent); outline-offset: 3px; }
.item__buy { grid-row: 4; display: grid; grid-template-columns: 1fr minmax(136px, auto); align-items: center; gap: 12px; margin-top: 8px; }
.item__price { margin: 0; font: 900 1.625rem / 1 var(--font-display); font-stretch: 72%; }
.item__add { height: 46px; padding: 0 16px; border: 2px solid #fff; background: #fff; color: #000; font: 800 1rem / 1 var(--font-display); font-stretch: 105%; cursor: pointer; }
.item__add:hover { background: var(--c-red); border-color: var(--c-red); color: #fff; }
</style>
