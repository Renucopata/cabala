import { describe, expect, it } from 'vitest'
import type { Product } from '../../shared/types/shop'
import { changeQty, orderMessage, orderTotal, parseOrder, whatsappUrl } from '../../app/utils/shop'

const products: Product[] = [
  { id: 'polera', name: 'Polera', description: '', price: 120, option: { label: 'Talla', values: ['M', 'L'] }, art: 'shirt' },
  { id: 'taza', name: 'Taza', description: '', price: 50, art: 'mug' },
  { id: 'raro', name: 'Afiche', description: '', price: null, art: 'poster' },
]

describe('order', () => {
  it('keeps each size on its own line and drops a line at zero', () => {
    let o = changeQty([], { id: 'polera', option: 'M' }, 1)
    o = changeQty(o, { id: 'polera', option: 'L' }, 1)
    o = changeQty(o, { id: 'polera', option: 'M' }, 1)
    expect(o).toEqual([{ id: 'polera', option: 'M', qty: 2 }, { id: 'polera', option: 'L', qty: 1 }])
    expect(changeQty(o, { id: 'polera', option: 'L' }, -1)).toHaveLength(1)
    expect(changeQty([], { id: 'taza' }, -1)).toEqual([])
    expect(changeQty([{ id: 'taza', qty: 20 }], { id: 'taza' }, 1)[0]!.qty).toBe(20)
  })
  it('survives broken or outdated storage', () => {
    expect(parseOrder('{oops', products)).toEqual([])
    expect(parseOrder(null, products)).toEqual([])
    expect(parseOrder(JSON.stringify([
      { id: 'taza', qty: 2 }, { id: 'ya-no-existe', qty: 1 }, { id: 'polera', qty: 1 }, { id: 'polera', option: 'XXL', qty: 1 }, { id: 'taza', qty: -4 }, null,
    ]), products)).toEqual([{ id: 'taza', qty: 2 }])
  })
  it('totals, and says when a price is missing', () => {
    expect(orderTotal([{ id: 'taza', qty: 2 }, { id: 'raro', qty: 1 }], products)).toEqual({ units: 3, total: 100, partial: true })
  })
  it('writes the message', () => {
    expect(orderMessage([{ id: 'polera', option: 'M', qty: 2 }, { id: 'raro', qty: 1 }], products)).toBe(
      '¡Hola, Cábala! Quiero hacer este pedido de la tienda:\n\n• 2 × Polera (talla M): Bs 240\n• 1 × Afiche\n\nTotal (sin los productos a consultar): Bs 240\n\n¿Cómo coordinamos el pago y la entrega?')
  })
  it('builds the link with and without a number', () => {
    expect(whatsappUrl('+591 700-00000', 'a & b\n¡c!')).toBe('https://wa.me/59170000000?text=a%20%26%20b%0A%C2%A1c!')
    expect(whatsappUrl('', 'x')).toBe('https://wa.me/?text=x')
  })
})
