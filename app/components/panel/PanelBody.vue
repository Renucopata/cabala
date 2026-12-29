<script setup lang="ts">
import { adPositions, BLOCK_NAMES, type EditBlock } from '~/utils/panel'

/** The article text as a list of blocks. Marks where the ads will fall, as the article page will place them. */
const blocks = defineModel<EditBlock[]>({ required: true })
const props = defineProps<{ ads: number }>()
const adsAt = computed(() => new Set(adPositions(blocks.value, props.ads)))
const adding = ref<number | null>(null)
const kinds = Object.keys(BLOCK_NAMES) as EditBlock['kind'][]

let n = 0
function add(at: number, kind: EditBlock['kind']) {
  const list = [...blocks.value]
  list.splice(at, 0, { key: `nuevo-${n++}`, kind, text: '', caption: '' })
  blocks.value = list
  adding.value = null
}
function move(i: number, d: -1 | 1) {
  const list = [...blocks.value]
  const [b] = list.splice(i, 1)
  list.splice(i + d, 0, b!)
  blocks.value = list
}
const remove = (i: number) => { blocks.value = blocks.value.filter((_, k) => k !== i) }
function photo(b: EditBlock, e: Event) {
  const file = (e.target as HTMLInputElement).files?.[0]
  if (file) b.image = URL.createObjectURL(file)
}
</script>

<template>
  <div class="bodyed">
    <template v-for="(b, i) in blocks" :key="b.key">
      <p v-if="adsAt.has(i)" class="bodyed__ad">Aquí aparecerá un anuncio. El sitio lo ubica solo, entre dos párrafos.</p>
      <div class="block" :class="`block--${b.kind}`">
        <div class="block__bar">
          <span class="block__kind">{{ BLOCK_NAMES[b.kind] }}</span>
          <span class="block__tools">
            <button type="button" :disabled="i === 0" aria-label="Subir" @click="move(i, -1)">↑</button>
            <button type="button" :disabled="i === blocks.length - 1" aria-label="Bajar" @click="move(i, 1)">↓</button>
            <button type="button" aria-label="Quitar" @click="remove(i)">✕</button>
          </span>
        </div>
        <textarea v-if="b.kind === 'p'" v-model="b.text" :aria-label="`Párrafo ${i + 1}`" placeholder="Escribe el párrafo…" />
        <input v-else-if="b.kind === 'h2'" v-model="b.text" class="block__h2" aria-label="Subtítulo" placeholder="Subtítulo">
        <template v-else-if="b.kind === 'quote'">
          <textarea v-model="b.text" class="block__quote" aria-label="Cita" placeholder="La frase que quieres destacar" />
          <input v-model="b.caption" aria-label="Quién lo dijo" placeholder="Quién lo dijo (opcional)">
        </template>
        <template v-else-if="b.kind === 'figure'">
          <div class="block__photo">
            <img v-if="b.image" :src="b.image" alt="">
            <label class="btn btn--small">{{ b.image ? 'Cambiar foto' : 'Elegir foto' }}<input type="file" accept="image/*" class="visually-hidden" @change="photo(b, $event)"></label>
          </div>
          <input v-model="b.caption" aria-label="Pie de foto" placeholder="Pie de foto">
        </template>
        <template v-else>
          <input v-model="b.text" aria-label="Enlace del video" placeholder="Enlace del video (YouTube, Vimeo o archivo MP4)">
          <input v-model="b.caption" aria-label="Descripción del video" placeholder="Descripción (opcional)">
        </template>
      </div>
      <div class="bodyed__add" :class="{ 'is-open': adding === i + 1 }">
        <button type="button" class="bodyed__plus" :aria-expanded="adding === i + 1" @click="adding = adding === i + 1 ? null : i + 1">+ Añadir aquí</button>
        <span v-if="adding === i + 1" class="bodyed__kinds">
          <button v-for="k in kinds" :key="k" type="button" class="btn btn--small" @click="add(i + 1, k)">{{ BLOCK_NAMES[k] }}</button>
        </span>
      </div>
    </template>
    <div v-if="!blocks.length" class="bodyed__kinds">
      <button v-for="k in kinds" :key="k" type="button" class="btn btn--small" @click="add(0, k)">{{ BLOCK_NAMES[k] }}</button>
    </div>
  </div>
</template>

<style scoped>
.block { padding: 10px 12px 12px; border: 1px solid var(--p-line); border-radius: 8px; background: var(--p-surface); }
.block__bar { display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px; }
.block__kind { color: var(--p-mute); font-size: 0.75rem; font-weight: 700; }
.block__tools { display: flex; gap: 2px; opacity: 0.45; transition: opacity 0.15s; }
.block:hover .block__tools, .block:focus-within .block__tools { opacity: 1; }
.block__tools button { width: 30px; height: 28px; border: 0; border-radius: 4px; background: none; color: var(--p-ink); cursor: pointer; }
.block__tools button:hover:not(:disabled) { background: #e3e6e4; }
.block__tools button:disabled { opacity: 0.3; cursor: default; }
.block textarea, .block input { background: #fff !important; }
.block :is(textarea, input) + :is(textarea, input) { margin-top: 6px; }
.block textarea { min-height: 44px; font-size: 1rem !important; line-height: 1.6 !important; }
.block__h2 { font: 800 1.25rem / 1.2 var(--font-display) !important; font-stretch: 110% !important; }
.block__quote { font: 800 1.125rem / 1.3 var(--font-display) !important; font-stretch: 90% !important; }
.block--quote { border-left: 4px solid #e3262e; }
.block__photo { display: flex; align-items: flex-end; gap: 12px; margin-bottom: 6px; }
.block__photo img { width: 180px; aspect-ratio: 3 / 2; object-fit: cover; border-radius: 4px; }
.bodyed__add { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; min-height: 30px; padding: 2px 0; }
.bodyed__plus { padding: 4px 8px; border: 0; background: none; color: var(--p-mute); font: 600 0.8125rem / 1 var(--font-body); cursor: pointer; opacity: 0; transition: opacity 0.15s; }
.bodyed__add:hover .bodyed__plus, .bodyed__add.is-open .bodyed__plus, .bodyed__plus:focus-visible { opacity: 1; }
.bodyed__kinds { display: flex; flex-wrap: wrap; gap: 6px; }
.bodyed__ad {
  margin: 4px 0 10px;
  padding: 12px 14px;
  border: 2px dashed #b38600;
  border-radius: 8px;
  background: repeating-linear-gradient(-45deg, #fff6d6 0 10px, #fff0bd 10px 20px);
  font-size: 0.8125rem;
  font-weight: 600;
}
@media (hover: none) { .bodyed__plus, .block__tools { opacity: 1; } }
</style>
