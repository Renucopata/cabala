import type { Product } from '#shared/types/shop'

export default defineEventHandler(async () => (await useStorage('assets:shop').getItem<Product[]>('products.json')) ?? [])
