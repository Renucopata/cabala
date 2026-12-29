import type { OrderLine, Product } from '#shared/types/shop'

export const MAX_QTY = 20
export const bs = (n: number) => `Bs ${n}`

const same = (a: OrderLine, b: Pick<OrderLine, 'id' | 'option'>) => a.id === b.id && a.option === b.option

/** The order with `qty` more (or fewer) of an item. A line that reaches zero leaves. */
export function changeQty(order: OrderLine[], item: Pick<OrderLine, 'id' | 'option'>, by: number): OrderLine[] {
  const line = order.find((l) => same(l, item))
  const qty = Math.min(MAX_QTY, (line?.qty ?? 0) + by)
  if (!line) return qty > 0 ? [...order, { ...item, qty }] : order
  return qty > 0 ? order.map((l) => (l === line ? { ...l, qty } : l)) : order.filter((l) => l !== line)
}

/** Reads a stored order, dropping anything broken or no longer for sale. */
export function parseOrder(raw: string | null, products: Product[]): OrderLine[] {
  try {
    const list: unknown = JSON.parse(raw ?? '[]')
    if (!Array.isArray(list)) return []
    return list.flatMap((l): OrderLine[] => {
      const p = products.find((x) => x.id === l?.id)
      if (!p || !Number.isInteger(l.qty) || l.qty < 1) return []
      if (p.option ? !p.option.values.includes(l.option) : l.option !== undefined) return []
      return [{ id: p.id, ...(p.option ? { option: l.option } : {}), qty: Math.min(MAX_QTY, l.qty) }]
    })
  } catch {
    return []
  }
}

/** Units, and the total in bolivianos. `partial` when something has no price yet. */
export function orderTotal(order: OrderLine[], products: Product[]) {
  let units = 0, total = 0, partial = false
  for (const l of order) {
    const price = products.find((p) => p.id === l.id)?.price ?? null
    units += l.qty
    if (price === null) partial = true
    else total += price * l.qty
  }
  return { units, total, partial }
}

/** The WhatsApp message, as the reader would write it. */
export function orderMessage(order: OrderLine[], products: Product[]): string {
  const lines = order.flatMap((l) => {
    const p = products.find((x) => x.id === l.id)
    if (!p) return []
    const option = p.option && l.option ? ` (${p.option.label.toLowerCase()} ${l.option})` : ''
    return [`• ${l.qty} × ${p.name}${option}${p.price === null ? '' : `: ${bs(p.price * l.qty)}`}`]
  })
  const { total, partial } = orderTotal(order, products)
  return [
    '¡Hola, Cábala! Quiero hacer este pedido de la tienda:',
    '',
    ...lines,
    ...(total ? ['', `Total${partial ? ' (sin los productos a consultar)' : ''}: ${bs(total)}`] : []),
    '',
    '¿Cómo coordinamos el pago y la entrega?',
  ].join('\n')
}

/** With no number, WhatsApp lets the reader choose who to send it to. */
export const whatsappUrl = (number: string, text: string) =>
  `https://wa.me/${String(number).replace(/\D/g, '')}?text=${encodeURIComponent(text)}`
