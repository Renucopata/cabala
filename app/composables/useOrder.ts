import type { OrderLine, Product } from '#shared/types/shop'
import { changeQty, orderMessage, orderTotal, parseOrder, whatsappUrl } from '~/utils/shop'

const KEY = 'cabala:pedido'

/** The reader's order. It lives on their device until they send it over WhatsApp. */
export function useOrder(products: Ref<Product[]>) {
  const order = useState<OrderLine[]>('order', () => [])
  const { whatsapp } = useRuntimeConfig().public

  onMounted(() => {
    try { order.value = parseOrder(localStorage.getItem(KEY), products.value) } catch { /* storage blocked */ }
  })
  function save(next: OrderLine[]) {
    order.value = next
    try { localStorage.setItem(KEY, JSON.stringify(next)) } catch { /* storage blocked */ }
  }

  return {
    order,
    summary: computed(() => orderTotal(order.value, products.value)),
    link: computed(() => whatsappUrl(String(whatsapp ?? ''), orderMessage(order.value, products.value))),
    change: (item: Pick<OrderLine, 'id' | 'option'>, by: number) => save(changeQty(order.value, item, by)),
    clear: () => save([]),
  }
}
