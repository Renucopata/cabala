<script setup lang="ts">
import type { Ad, AdPlacement, Sponsor } from '#shared/types/ads'
import { adProblems, PLACEMENTS, TEMPLATES, templateDefaults } from '~/utils/panel-ads'

const id = String(useRoute().params.id)
const isNew = id === 'nuevo'
const { data: issue } = await useIssue('latest')
const { data: ads } = await useIssueAds(issue.value?.number ?? 0)
const loaded = ads.value.find((a) => a.id === id)
if (!isNew && !loaded) throw createError({ statusCode: 404, message: 'Anuncio no encontrado', fatal: true })
const { show } = usePanelToast()

const sponsors = [...new Map(ads.value.map((a) => [a.sponsor.slug, a.sponsor])).values()]
const NEW_SPONSOR: Sponsor = { slug: 'nuevo', name: 'Tu marca', colors: { base: '#1d1d1d', ink: '#ffffff', accent: '#e3262e', accentInk: '#ffffff' } }
const blank = {
  id: 'nuevo',
  sponsor: NEW_SPONSOR,
  isExample: true,
  placements: ['article-inline'],
  board: 'Tu mensaje en el tablero',
  title: 'Tu título',
  text: 'Una frase que invite a jugar.',
  cta: { label: 'Conocer más', url: '' },
  template: 'scratch',
  ...templateDefaults('scratch'),
} as Ad
const ad = ref<Ad>(structuredClone(toRaw(loaded ?? blank)))
if (!ad.value.cta.url) ad.value.cta.url = ''

/* Sponsor: pick one already on file, or start a new one. */
const sponsorSlug = ref(ad.value.sponsor.slug)
watch(sponsorSlug, (slug) => {
  ad.value.sponsor = structuredClone(toRaw(sponsors.find((s) => s.slug === slug) ?? NEW_SPONSOR))
})
const colorFields: { key: keyof Sponsor['colors']; name: string }[] = [
  { key: 'base', name: 'Fondo' },
  { key: 'ink', name: 'Texto' },
  { key: 'accent', name: 'Botón' },
  { key: 'accentInk', name: 'Texto del botón' },
]
function logo(e: Event) {
  const file = (e.target as HTMLInputElement).files?.[0]
  if (file) ad.value.sponsor.logo = { url: URL.createObjectURL(file), alt: ad.value.sponsor.name }
}

/* Template: switching keeps what was written for each game, so going back loses nothing. */
const kept: Partial<Record<Ad['template'], object>> = {}
function useTemplate(t: Ad['template']) {
  if (t === ad.value.template) return
  const { template, penalty, scratch, colors, ...common } = ad.value as Ad & Record<string, unknown>
  kept[template] = { penalty, scratch, colors }
  ad.value = { ...common, template: t, ...(kept[t] ?? templateDefaults(t)) } as Ad
}
const swatches = computed(() => (ad.value.template === 'colors' ? ad.value.colors.swatches : []))
const addSwatch = () => swatches.value.push({ name: 'Nuevo', value: '#888888' })
const removeSwatch = (i: number) => swatches.value.splice(i, 1)

/* Where it appears. Only one ad per issue can be the golden ticket. */
const goldTaken = computed(() => ads.value.find((a) => a.id !== ad.value.id && a.placements.includes('album-sticker')))
function toggle(p: AdPlacement, on: boolean) {
  ad.value.placements = on ? [...ad.value.placements, p] : ad.value.placements.filter((x) => x !== p)
}
const everywhere = computed({
  get: () => !ad.value.articles?.length,
  set: (all: boolean) => { ad.value.articles = all ? [] : (issue.value?.articles.slice(0, 3).map((a) => a.slug) ?? []) },
})
function target(slug: string, on: boolean) {
  const list = ad.value.articles ?? []
  ad.value.articles = on ? [...list, slug] : list.filter((s) => s !== slug)
}

/* Preview. The game remounts when the template or the sponsor changes. */
const tab = ref<'article' | 'album'>('article')
const shown = computed<Ad>(() => ({ ...ad.value, cta: { label: ad.value.cta.label, url: ad.value.cta.url || undefined } }))
const unitKey = computed(() => `${ad.value.template}-${ad.value.sponsor.slug}-${JSON.stringify(ad.value.sponsor.colors)}`)
const problems = computed(() => adProblems(shown.value))

function publish() {
  if (problems.value.length) return show(problems.value[0]!)
  show(isNew ? 'En el CMS real, el anuncio aparecería ahora en los lugares elegidos.' : 'En el CMS real, los cambios estarían en el sitio en segundos.')
}
</script>

<template>
  <PanelShell :title="isNew ? 'Nuevo anuncio' : `Anuncio: ${loaded?.sponsor.name}`" :back="{ to: '/panel', label: `Edición ${issue?.number}` }">
    <template #actions>
      <button type="button" class="btn" @click="show('Borrador guardado. (En esta demostración no se guarda nada.)')">Guardar borrador</button>
      <button type="button" class="btn btn--go" @click="publish">Publicar</button>
    </template>

    <div class="cols">
      <div class="cols__form">
        <section class="card">
          <h2>Patrocinador</h2>
          <PanelField v-slot="{ id: fid }" label="Marca">
            <select :id="fid" v-model="sponsorSlug">
              <option v-for="s in sponsors" :key="s.slug" :value="s.slug">{{ s.name }}</option>
              <option value="nuevo">Nuevo patrocinador…</option>
            </select>
          </PanelField>
          <template v-if="sponsorSlug === 'nuevo'">
            <PanelField v-slot="{ id: fid }" label="Nombre"><input :id="fid" v-model="ad.sponsor.name"></PanelField>
            <div class="logo-row">
              <img v-if="ad.sponsor.logo" :src="ad.sponsor.logo.url" alt="">
              <label class="btn btn--small">{{ ad.sponsor.logo ? 'Cambiar logo' : 'Subir logo (opcional)' }}<input type="file" accept="image/*" class="visually-hidden" @change="logo"></label>
              <span class="small">Sin logo, el nombre se escribe con la letra de la revista.</span>
            </div>
          </template>
          <div class="colors">
            <label v-for="c in colorFields" :key="c.key" class="color">
              <input v-model="ad.sponsor.colors[c.key]" type="color">
              <span>{{ c.name }}</span>
            </label>
          </div>
        </section>

        <section class="card">
          <h2>Juego</h2>
          <div class="templates" role="radiogroup" aria-label="Juego del anuncio">
            <button v-for="t in TEMPLATES" :key="t.id" type="button" role="radio" class="template" :aria-checked="ad.template === t.id" @click="useTemplate(t.id)">
              <strong>{{ t.name }}</strong>
              <span>{{ t.hint }}</span>
            </button>
          </div>
        </section>

        <section class="card">
          <h2>Textos</h2>
          <PanelField v-slot="{ id: fid }" label="Título" :count="ad.title.length" :max="40"><input :id="fid" v-model="ad.title"></PanelField>
          <PanelField v-slot="{ id: fid }" label="Texto" :count="ad.text.length" :max="90"><textarea :id="fid" v-model="ad.text" /></PanelField>
          <PanelField v-slot="{ id: fid }" label="Línea del tablero LED" hint="Corre por el tablero del álbum y al final de los artículos." :count="ad.board.length" :max="60"><input :id="fid" v-model="ad.board"></PanelField>

          <template v-if="ad.template === 'penalty'">
            <PanelField v-slot="{ id: fid }" label="Texto de la tarjeta" hint="Aparece cuando termina el tercer penal."><input :id="fid" v-model="ad.penalty.cardText"></PanelField>
            <div class="two">
              <PanelField v-slot="{ id: fid }" label="Si mete goles"><input :id="fid" v-model="ad.penalty.win"></PanelField>
              <PanelField v-slot="{ id: fid }" label="Si no mete ninguno"><input :id="fid" v-model="ad.penalty.lose"></PanelField>
            </div>
          </template>
          <template v-else-if="ad.template === 'scratch'">
            <div class="two">
              <PanelField v-slot="{ id: fid }" label="Pista sobre el hielo"><input :id="fid" v-model="ad.scratch.hint"></PanelField>
              <PanelField v-slot="{ id: fid }" label="Mensaje debajo"><input :id="fid" v-model="ad.scratch.reveal"></PanelField>
            </div>
          </template>
          <template v-else>
            <PanelField v-slot="{ id: fid }" label="Pista"><input :id="fid" v-model="ad.colors.hint"></PanelField>
            <fieldset class="swatches">
              <legend>Colores para elegir (de 2 a 6)</legend>
              <div v-for="(s, i) in swatches" :key="i" class="swatch">
                <input v-model="s.value" type="color" :aria-label="`Color ${i + 1}`">
                <input v-model="s.name" :aria-label="`Nombre del color ${i + 1}`">
                <button type="button" class="btn btn--small" :disabled="swatches.length <= 2" @click="removeSwatch(i)">Quitar</button>
              </div>
              <button v-if="swatches.length < 6" type="button" class="btn btn--small" @click="addSwatch">Añadir color</button>
            </fieldset>
          </template>
        </section>

        <section class="card">
          <h2>Botón</h2>
          <div class="two">
            <PanelField v-slot="{ id: fid }" label="Texto del botón"><input :id="fid" v-model="ad.cta.label"></PanelField>
            <PanelField v-slot="{ id: fid }" label="Enlace" hint="Vacío: el botón explica que es un ejemplo."><input :id="fid" v-model="ad.cta.url" type="url" placeholder="https://"></PanelField>
          </div>
          <label class="check"><input v-model="ad.isExample" type="checkbox"> Es un anuncio de ejemplo (la etiqueta dice “Publicidad · Ejemplo”)</label>
        </section>

        <section class="card">
          <h2>Dónde aparece</h2>
          <label v-for="p in PLACEMENTS" :key="p.id" class="check check--block" :class="{ 'is-off': p.id === 'album-sticker' && goldTaken }">
            <input type="checkbox" :checked="ad.placements.includes(p.id)" :disabled="p.id === 'album-sticker' && !!goldTaken" @change="toggle(p.id, ($event.target as HTMLInputElement).checked)">
            <span><strong>{{ p.name }}</strong><span class="small">{{ p.id === 'album-sticker' && goldTaken ? `Ya la tiene ${goldTaken.sponsor.name} en esta edición.` : p.hint }}</span></span>
          </label>
          <div class="targets">
            <label class="check"><input v-model="everywhere" type="radio" :value="true"> En todos los artículos</label>
            <label class="check"><input v-model="everywhere" type="radio" :value="false"> Solo en algunos</label>
            <div v-if="!everywhere" class="targets__list">
              <label v-for="a in issue?.articles" :key="a.slug" class="check">
                <input type="checkbox" :checked="ad.articles?.includes(a.slug)" @change="target(a.slug, ($event.target as HTMLInputElement).checked)"> {{ a.title }}
              </label>
            </div>
          </div>
        </section>
      </div>

      <aside class="cols__preview" aria-label="Vista previa">
        <div class="sticky">
          <div class="tabs" role="tablist">
            <button type="button" role="tab" :aria-selected="tab === 'article'" @click="tab = 'article'">En un artículo</button>
            <button type="button" role="tab" :aria-selected="tab === 'album'" @click="tab = 'album'">En el álbum</button>
          </div>
          <div class="screen">
            <template v-if="tab === 'article'">
              <p class="screen__text">…y el equipo volvió a la cancha con otra cara en el segundo tiempo.</p>
              <AdUnit :key="unitKey" :ad="shown" placement="article-inline" />
              <p class="screen__text">El partido se resolvió en los últimos minutos.</p>
            </template>
            <template v-else>
              <AdBoard :ads="[shown]" placement="album-board" @open="show('En el sitio, tocar el tablero abre el anuncio.')" />
              <div v-if="ad.placements.includes('album-sticker')" class="screen__ticket">
                <p class="preview-label">Entrada dorada</p>
                <AdTicket :ad="shown" />
              </div>
              <p v-else class="screen__note">Marca “Entrada dorada” para ver la figurita especial.</p>
            </template>
          </div>
          <p v-if="problems.length" class="warn" role="status">{{ problems[0] }}</p>
          <p v-else class="ok">Listo para publicar.</p>
        </div>
      </aside>
    </div>
  </PanelShell>
</template>

<style scoped>
.cols { display: grid; grid-template-columns: minmax(0, 1fr) 400px; gap: 28px; align-items: start; }
.cols__preview .sticky { position: sticky; top: 16px; }
.small { display: block; color: var(--p-mute); font-size: 0.8125rem; }
.two { display: grid; grid-template-columns: 1fr 1fr; gap: 0 14px; margin-top: 16px; }
.two :deep(.field + .field) { margin-top: 0; }
.logo-row { display: flex; align-items: center; flex-wrap: wrap; gap: 10px; margin-top: 14px; }
.logo-row img { height: 32px; width: auto; }
.colors { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 10px; margin-top: 16px; }
.color { display: grid; justify-items: start; gap: 4px; font-size: 0.8125rem; font-weight: 600; }
.color input, .swatch input[type='color'] { width: 100%; height: 38px; padding: 2px; border: 1px solid var(--p-line); border-radius: 6px; background: #fff; cursor: pointer; }
.templates { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; }
.template { display: grid; align-content: start; gap: 4px; padding: 14px; border: 1px solid var(--p-line); border-radius: 8px; background: #fff; color: var(--p-ink); text-align: left; font: inherit; cursor: pointer; }
.template strong { font: 800 1.0625rem / 1 var(--font-display); font-stretch: 110%; }
.template span { color: var(--p-mute); font-size: 0.8125rem; line-height: 1.35; }
.template[aria-checked='true'] { border-color: var(--p-go); box-shadow: inset 0 0 0 2px var(--p-go); }
.swatches { margin: 16px 0 0; padding: 0; border: 0; }
.swatches legend { margin-bottom: 6px; font-weight: 700; }
.swatch { display: grid; grid-template-columns: 52px minmax(0, 1fr) auto; gap: 8px; align-items: center; margin-bottom: 8px; }
.swatch .btn:disabled { opacity: 0.4; cursor: default; }
.check { display: flex; align-items: center; gap: 8px; margin-top: 12px; cursor: pointer; }
.check input { width: 18px; height: 18px; accent-color: var(--p-go); }
.check--block { align-items: flex-start; padding: 10px 0; margin: 0; border-top: 1px solid var(--p-line); }
.check--block:first-of-type { border-top: 0; padding-top: 0; }
.check--block input { margin-top: 2px; flex: none; }
.check--block > span { display: grid; gap: 2px; }
.check.is-off { cursor: default; opacity: 0.6; }
.targets { margin-top: 6px; padding-top: 6px; border-top: 1px solid var(--p-line); }
.targets__list { display: grid; margin: 4px 0 0 26px; max-height: 220px; overflow: auto; }
.targets__list .check { margin-top: 8px; font-size: 0.875rem; }
.tabs { display: flex; gap: 4px; margin-bottom: 10px; }
.tabs button { flex: 1; padding: 9px; border: 1px solid var(--p-line); border-radius: 6px; background: #fff; color: var(--p-ink); font: 700 0.875rem / 1 var(--font-body); cursor: pointer; }
.tabs button[aria-selected='true'] { border-color: var(--p-ink); background: var(--p-ink); color: #fff; }
.screen { overflow: hidden; padding: 18px 16px; border: 10px solid #141614; border-radius: 28px; background: #000; color: #fff; container-type: inline-size; }
.screen__text { margin: 0 0 18px; font-family: var(--font-body); font-size: 1rem; line-height: 1.6; color: #ddd; }
.screen__text:last-child { margin: 18px 0 0; }
.screen__ticket { margin-top: 20px; text-align: center; }
.screen__ticket :deep(.ticket) { width: 100%; }
.screen__note { margin: 16px 0 0; color: #aaa; font-size: 0.8125rem; text-align: center; }
.preview-label { margin: 0 0 8px; color: #aaa; font-size: 0.75rem; font-weight: 700; }
.warn, .ok { margin: 10px 0 0; padding: 9px 12px; border-radius: 6px; font-size: 0.875rem; font-weight: 600; }
.warn { background: #fff0bd; color: #6b4f00; }
.ok { background: #d6efe0; color: #0a653a; }
@media (max-width: 1100px) {
  .cols { grid-template-columns: minmax(0, 1fr); }
  .cols__preview { order: -1; }
  .cols__preview .sticky { position: static; max-width: 420px; }
}
@media (max-width: 600px) {
  .two, .templates { grid-template-columns: minmax(0, 1fr); }
  .two :deep(.field + .field) { margin-top: 16px; }
  .colors { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
</style>
