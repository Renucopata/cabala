<script setup lang="ts">
import type { OrderLine, Product } from '#shared/types/shop'
import { bs } from '~/utils/shop'

/** The order: a bar at the foot of the shop and a sheet to check it before sending it over WhatsApp. */
const props = defineProps<{ order: OrderLine[]; products: Product[]; summary: { units: number; total: number; partial: boolean }; link: string }>()
const emit = defineEmits<{ change: [Pick<OrderLine, 'id' | 'option'>, number]; clear: [] }>()

const dialog = ref<HTMLDialogElement | null>(null)
const sent = ref(false)
const lines = computed(() => props.order.flatMap((line) => {
  const product = props.products.find((p) => p.id === line.id)
  return product ? [{ line, product }] : []
}))
const total = computed(() => (props.summary.total ? `${bs(props.summary.total)}${props.summary.partial ? ' + a consultar' : ''}` : 'A consultar'))
function show() {
  sent.value = false
  dialog.value?.showModal()
}
watch(() => props.order.length, (n) => { if (!n) dialog.value?.close() })
</script>

<template>
  <div>
    <Transition name="bar">
      <button v-if="summary.units" type="button" class="bar" @click="show">
        <span class="bar__units">{{ summary.units }}</span>
        <span class="bar__label">Ver mi pedido</span>
        <span class="bar__total">{{ total }}</span>
      </button>
    </Transition>

    <dialog ref="dialog" class="order" aria-labelledby="order-title" data-lenis-prevent @click.self="dialog?.close()">
      <div class="order__in">
        <header>
          <h2 id="order-title">Tu pedido</h2>
          <button type="button" class="order__close" @click="dialog?.close()">Cerrar</button>
        </header>
        <ul>
          <li v-for="{ line, product } in lines" :key="`${line.id}-${line.option}`">
            <span class="order__pic"><ShopArt :art="product.art" :tint="line.option" /></span>
            <span class="order__name"><b>{{ product.name }}</b><small>{{ [line.option && `${product.option?.label} ${line.option}`, product.price === null ? 'A consultar' : bs(product.price * line.qty)].filter(Boolean).join(' · ') }}</small></span>
            <ShopStepper :qty="line.qty" :name="product.name" @change="emit('change', { id: line.id, ...(line.option ? { option: line.option } : {}) }, $event)" />
          </li>
        </ul>
        <p class="order__total"><span>Total</span><b>{{ total }}</b></p>
        <a class="order__send" :href="link" target="_blank" rel="noopener" @click="sent = true">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15L2 22l5.200-1.350A10 10 0 1 0 12 2Zm0 18.200a8.200 8.200 0 0 1-4.200-1.150l-.300-.180-3.100.810.830-3-.200-.310A8.200 8.200 0 1 1 12 20.200Zm4.500-6.140c-.250-.120-1.460-.720-1.680-.800-.230-.080-.390-.120-.560.120-.160.250-.640.800-.780.970-.140.160-.290.180-.530.060a6.700 6.700 0 0 1-3.360-2.930c-.250-.440.250-.410.730-1.350.080-.170.040-.310-.020-.430l-.760-1.820c-.200-.480-.400-.410-.550-.420h-.480a.920.920 0 0 0-.660.310c-.230.250-.870.850-.870 2.070s.890 2.400 1.010 2.570c.120.160 1.750 2.670 4.240 3.740 1.570.680 2.190.740 2.970.620.480-.070 1.460-.600 1.670-1.170.200-.580.200-1.070.140-1.180-.060-.100-.220-.160-.470-.290Z" /></svg>
          Pedir por WhatsApp
        </a>
        <p class="order__note">Se abre WhatsApp con el mensaje escrito. Ahí coordinamos el pago y la entrega.</p>
        <button v-if="sent" type="button" class="order__clear" @click="emit('clear')">Ya lo envié, vaciar el pedido</button>
      </div>
    </dialog>
  </div>
</template>

<style scoped>
.bar {
  position: fixed;
  left: 50%;
  bottom: max(14px, env(safe-area-inset-bottom));
  z-index: 20;
  display: grid;
  grid-template-columns: auto 1fr auto;
  align-items: center;
  gap: 12px;
  width: min(100% - 28px, 520px);
  height: 60px;
  padding: 0 18px 0 12px;
  border: 0;
  background: #fff;
  color: #000;
  box-shadow: 0 0 0 5px #000, 0 14px 34px #000;
  translate: -50% 0;
  cursor: pointer;
}
.bar__units { display: grid; place-items: center; min-width: 36px; height: 36px; padding: 0 6px; background: var(--c-red); color: #fff; font: 900 1.125rem / 1 var(--font-display); }
.bar__label { font: 800 1.0625rem / 1 var(--font-display); text-align: left; }
.bar__total { font: 900 1.25rem / 1 var(--font-display); font-stretch: 75%; }
.bar-enter-active, .bar-leave-active { transition: transform 0.35s cubic-bezier(0.2, 0.9, 0.3, 1.2), opacity 0.2s; }
.bar-enter-from, .bar-leave-to { transform: translateY(90px); opacity: 0; }

.order { position: fixed; inset: auto 0 0; width: min(100%, 520px); max-width: none; max-height: 92svh; margin: 0 auto; padding: 0; border: 0; background: #111; color: #fff; overflow: hidden auto; overscroll-behavior: contain; }
.order[open] { animation: rise 0.4s cubic-bezier(0.2, 0.9, 0.25, 1); }
.order::backdrop { background: rgb(0 0 0 / 0.75); }
@keyframes rise { from { transform: translateY(60%); opacity: 0; } }
.order__in { display: grid; gap: 16px; padding: 18px 16px max(20px, env(safe-area-inset-bottom)); }
.order header { display: flex; align-items: center; justify-content: space-between; }
.order h2 { margin: 0; font: 900 1.625rem / 1 var(--font-display); font-stretch: 115%; }
.order__close { padding: 12px 0 12px 12px; border: 0; background: none; color: #fff; font: 800 1rem / 1 var(--font-display); cursor: pointer; }
.order ul { margin: 0; padding: 0; list-style: none; }
.order li { display: grid; grid-template-columns: 56px minmax(0, 1fr) 124px; align-items: center; gap: 12px; padding: 12px 0; border-top: 1px solid #ffffff38; }
.order__pic { background: #f3f4f1; }
.order__name { display: grid; gap: 5px; line-height: 1.15; }
.order__name b { font-size: 1rem; }
.order__name small { font-size: var(--step--1); color: var(--c-ink-soft); }
.order__total { display: flex; align-items: baseline; justify-content: space-between; margin: 0; padding-top: 14px; border-top: 1px solid #ffffff38; font-weight: 700; line-height: 1; }
.order__total b { font: 900 2rem / 1 var(--font-display); font-stretch: 72%; }
.order__send { display: flex; align-items: center; justify-content: center; gap: 10px; min-height: 58px; background: var(--c-green); color: #fff; font: 800 1.125rem / 1 var(--font-display); font-stretch: 105%; text-decoration: none; }
.order__send:hover { background: #fff; color: #000; }
.order__send svg { width: 26px; height: 26px; fill: currentColor; }
.order__note { margin: 0; font-size: var(--step--1); line-height: 1.45; color: var(--c-ink-soft); text-align: center; }
.order__clear { justify-self: center; padding: 12px; border: 0; background: none; color: #fff; font: 600 0.9375rem / 1 var(--font-body); text-decoration: underline; text-underline-offset: 4px; cursor: pointer; }
@media (min-width: 720px) { .order { inset: 0; height: fit-content; margin: auto; } .order__in { padding: 26px 28px; } }
</style>
