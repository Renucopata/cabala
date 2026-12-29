import type { ImageRef } from './content'

/** A drawing that stands in until there is a photo of the real product. */
export type ProductArt = 'shirt' | 'scarf' | 'cap' | 'mug' | 'poster' | 'pack'

export type Product = {
  id: string
  name: string
  description: string
  /** In bolivianos. Empty: it is agreed over WhatsApp. */
  price: number | null
  /** One choice at most (a size, a colour). */
  option?: { label: string; values: string[] }
  art: ProductArt
  photo?: ImageRef
}

export type OrderLine = { id: string; option?: string; qty: number }
