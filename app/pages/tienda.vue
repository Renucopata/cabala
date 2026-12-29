<script setup lang="ts">
import type { Product } from '#shared/types/shop'

const { data: products, error } = await useFetch<Product[]>('/api/products', { key: 'products', default: () => [] })
if (error.value) throw createError({ statusCode: 503, message: 'No se pudo cargar la tienda', fatal: true })
const { order, summary, link, change, clear } = useOrder(products)

const { siteUrl } = useRuntimeConfig().public
const title = 'Tienda | Revista Cábala'
const description = 'Poleras, bufandas y más de la revista. Elige y haz tu pedido por WhatsApp.'
useSeoMeta({ title, description, ogTitle: title, ogDescription: description, ogType: 'website', ogImage: absoluteUrl('/brand/logo.png', siteUrl) })
</script>

<template>
  <main class="shop">
    <SiteHeader />
    <header class="shop__head">
      <h1>Tienda</h1>
      <p>Elige lo que quieras y pídelo por WhatsApp. El pago y la entrega se coordinan ahí mismo.</p>
      <!-- Demo only: remove with the real products. -->
      <p class="shop__demo">Productos y precios de ejemplo.</p>
    </header>
    <FlagStripe class="shop__stripe" :skew="-2" />
    <div v-if="products.length" class="shop__grid">
      <ShopItem v-for="p in products" :key="p.id" :product="p" :order="order" @change="change" />
    </div>
    <p v-else class="shop__empty">Pronto habrá productos aquí.</p>
    <ShopOrder :order="order" :products="products" :summary="summary" :link="link" @change="change" @clear="clear" />
  </main>
</template>

<style scoped>
.shop { position: relative; overflow-x: clip; padding: clamp(84px, 12vw, 128px) 0 140px; }
.shop__head { max-width: 1180px; margin: 0 auto; padding: 0 var(--gutter) 30px; }
.shop h1 { margin: 0; font: 900 clamp(4.2rem, 21vw, 12rem) / 0.8 var(--font-display); font-stretch: 100%; letter-spacing: -0.02em; text-transform: uppercase; }
.shop__head p { margin: 20px 0 0; max-width: 46ch; line-height: 1.5; }
.shop__head .shop__demo { margin-top: 8px; font-size: var(--step--1); color: var(--c-ink-soft); }
.shop__stripe { margin-bottom: 36px; }
.shop__grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 290px), 1fr)); gap: 20px; max-width: 1180px; margin: 0 auto; padding: 0 var(--gutter); }
.shop__empty { padding: 0 var(--gutter); }
</style>
