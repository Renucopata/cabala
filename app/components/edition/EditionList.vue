<script setup lang="ts">
import type { EditionSummary } from '#shared/types/edition'
import { editionName, groupEditions, monthOf, monthYear, searchEditions, yearOf, type Order } from '~/utils/editions'

/** Every edition in a plain list: search by title (its own and its articles') and order by date or month. */
const props = defineProps<{ editions: EditionSummary[]; query: string; order: Order }>()
const emit = defineEmits<{ open: [MouseEvent, EditionSummary]; change: [{ query: string; order: Order }] }>()

const query = ref(props.query)
const order = ref(props.order)
const { index, load } = useEditionIndex()
onMounted(() => { if (query.value) void load() })

const found = computed(() => searchEditions(props.editions, query.value, index.value))
const groups = computed(() => groupEditions(found.value, order.value))
const count = computed(() => (query.value.trim() ? `${found.value.length} ${found.value.length === 1 ? 'edición encontrada' : 'ediciones encontradas'}` : `${props.editions.length} ediciones`))
const orders: { value: Order; label: string }[] = [
  { value: 'recientes', label: 'Más recientes' },
  { value: 'antiguas', label: 'Más antiguas' },
  { value: 'mes', label: 'Por mes' },
]

// The address follows, so coming back from an edition finds the same list.
let timer: ReturnType<typeof setTimeout> | undefined
watch([query, order], () => {
  if (query.value) void load()
  clearTimeout(timer)
  timer = setTimeout(() => emit('change', { query: query.value.trim(), order: order.value }), 350)
})
onBeforeUnmount(() => clearTimeout(timer))
</script>

<template>
  <section class="list" aria-label="Lista de ediciones">
    <form class="tools" role="search" action="/ediciones" @submit.prevent>
      <input type="hidden" name="vista" value="lista">
      <label class="find">
        <span class="visually-hidden">Buscar por título</span>
        <svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="8.5" cy="8.5" r="5.5" /><path d="m13 13 5 5" /></svg>
        <input v-model="query" type="search" name="buscar" placeholder="Busca un título o un jugador" autocomplete="off" enterkeyhint="search" @focus="load">
      </label>
      <fieldset class="order">
        <legend class="visually-hidden">Ordenar</legend>
        <label v-for="o in orders" :key="o.value"><input v-model="order" type="radio" name="orden" :value="o.value"><span>{{ o.label }}</span></label>
      </fieldset>
      <p class="count" aria-live="polite">{{ count }}</p>
    </form>

    <section v-for="g in groups" :key="g.heading" class="group">
      <h2>{{ g.heading }}</h2>
      <ol>
        <li v-for="{ edition: e, articles } in g.items" :key="e.id">
          <NuxtLink :to="`/ediciones/${e.id}`" class="row" @click="emit('open', $event, e)">
            <NuxtImg :src="e.cover.url" alt="" width="64" height="93" densities="x1 x2" format="webp" loading="lazy" class="row__cover" />
            <span class="row__num" aria-hidden="true">{{ e.number ?? '★' }}</span>
            <span class="row__text">
              <span class="visually-hidden">{{ editionName(e) }}: </span>
              <span class="row__title">{{ e.title }}</span>
              <span v-if="articles.length" class="row__match">Adentro: {{ articles.slice(0, 2).join(' / ') }}<template v-if="articles.length > 2"> y {{ articles.length - 2 }} más</template></span>
              <span class="row__date">{{ order === 'mes' ? yearOf(e) : monthOf(e) }}<span class="visually-hidden">, {{ monthYear(e) }}</span><template v-if="e.count"> · {{ e.count }} artículos</template></span>
            </span>
          </NuxtLink>
        </li>
      </ol>
    </section>
    <div v-if="!found.length" class="none">
      <p>No encontramos “{{ query.trim() }}”. Prueba con un apellido, un club o el número de la edición.</p>
      <button type="button" @click="query = ''">Ver todas</button>
    </div>
  </section>
</template>

<style scoped>
.list { width: min(100%, 980px); margin: 0 auto; padding: 0 var(--gutter) var(--space-section); }
.tools { display: grid; gap: 14px; margin: 0 0 10px; }
.find { position: relative; display: block; }
.find svg { position: absolute; left: 14px; top: 50%; width: 22px; height: 22px; margin-top: -11px; fill: none; stroke: #000; stroke-width: 2.6; }
.find input { width: 100%; height: 54px; padding: 0 14px 0 48px; border: 0; border-radius: 0; background: #fff; color: #000; font: 600 1.0625rem / 1 var(--font-body); appearance: none; }
.find input::placeholder { color: #595959; opacity: 1; }
.order { display: flex; gap: 6px; margin: 0; padding: 0; border: 0; }
.order label { flex: 1 1 auto; position: relative; cursor: pointer; }
.order input { position: absolute; inset: 0; opacity: 0; cursor: pointer; }
.order span { display: block; padding: 14px 6px 13px; border: 2px solid #ffffff80; font: 800 0.875rem / 1 var(--font-display); font-stretch: 78%; text-align: center; white-space: nowrap; }
.order label:hover span { border-color: #fff; }
.order input:checked + span { background: #fff; border-color: #fff; color: #000; }
.order input:focus-visible + span { outline: 3px solid var(--accent); outline-offset: 3px; }
.count { margin: 0; font-size: var(--step--1); color: var(--c-ink-soft); }
.group h2 {
  position: sticky;
  top: 0;
  z-index: 1;
  margin: 0;
  padding: 16px 0 10px;
  background: #000;
  font: 900 var(--step-2) / 1 var(--font-display);
  font-stretch: 135%;
}
.group ol { margin: 0; padding: 0; list-style: none; }
.group li { border-top: 1px solid #ffffff38; }
.row { display: grid; grid-template-columns: 54px 3.1rem 1fr; align-items: center; gap: 14px; padding: 12px 0; text-decoration: none; }
.row__cover { width: 54px; height: auto; aspect-ratio: 640 / 934; object-fit: cover; box-shadow: 0 0 0 1px #ffffff40; transition: transform 0.25s var(--ease-flag); }
.row__num { font: 900 2.5rem / 1 var(--font-display); font-stretch: 52%; text-align: center; }
.row__text { display: grid; gap: 5px; min-width: 0; line-height: 1.25; }
.row__title { font-weight: 700; font-size: 1.0625rem; text-wrap: pretty; }
.row__match { font-size: 0.9375rem; color: #ffd98a; }
.row__date { font-size: var(--step--1); color: var(--c-ink-soft); }
.row:hover .row__title { text-decoration: underline; text-decoration-color: var(--c-red); text-decoration-thickness: 3px; text-underline-offset: 4px; }
.row:hover .row__cover { transform: scale(1.12) rotate(-2deg); }
.none { padding: 32px 0; }
.none p { margin: 0 0 18px; max-width: 46ch; line-height: 1.5; }
.none button { padding: 14px 18px; border: 2px solid #fff; background: none; color: #fff; font: 800 1rem / 1 var(--font-display); cursor: pointer; }
.none button:hover { background: #fff; color: #000; }
@media (min-width: 720px) {
  .tools { grid-template-columns: 1fr auto; align-items: center; }
  .count { grid-column: 1 / -1; }
  .order span { font-stretch: 100%; padding-inline: 16px; }
  .row { grid-template-columns: 64px 5rem 1fr; gap: 22px; }
  .row__cover { width: 64px; }
  .row__num { font-size: 3.5rem; }
  .row__title { font-size: 1.25rem; }
}
</style>
