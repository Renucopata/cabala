<script setup lang="ts">
import type { Accent, Article, ArticleSummary, HeroLayout, StickerCrop } from '#shared/types/content'
import { stickerTitle } from '~/utils/album'
import { NO_PHOTO, readingMinutes, toEditBlocks, type EditBlock } from '~/utils/panel'

const slug = String(useRoute().params.slug)
const isNew = slug === 'nuevo'
const { data: issue } = await useIssue('latest')
const { data: ads } = await useIssueAds(issue.value?.number ?? 0)
const loaded = isNew ? null : (await useArticle(slug)).data.value
if (!isNew && !loaded) throw createError({ statusCode: 404, message: 'Artículo no encontrado', fatal: true })
const { show } = usePanelToast()

const blank: Article = {
  slug: '',
  title: '',
  dek: '',
  publishedAt: new Date().toISOString(),
  section: { name: 'Picadito', slug: 'picadito' },
  issue: { number: issue.value?.number ?? 0, order: (issue.value?.articles.length ?? 0) + 1 },
  author: { name: '', role: '' },
  hero: { url: '', alt: '' },
  layout: { hero: 'flag', accent: 'red' },
  body: [],
}
const base = loaded ?? blank
const form = reactive({
  title: base.title,
  dek: base.dek,
  section: base.section.name,
  author: base.author?.name ?? '',
  role: base.author?.role ?? '',
  date: base.publishedAt.slice(0, 10),
  photo: base.hero.url,
  alt: base.hero.alt,
  hotspot: base.hero.hotspot ?? { x: 0.5, y: 0.22 },
  hero: base.layout.hero as HeroLayout,
  accent: base.layout.accent as Accent,
  lines: (base.layout.headlineLines ?? []).join('\n'),
  stickerTitle: base.sticker?.title ?? '',
  crop: { ...(base.sticker?.crop ?? { x: 0.5, y: 0, zoom: 1 }) } as StickerCrop,
})
const blocks = ref<EditBlock[]>(toEditBlocks(base.body))

const sections = [...new Set([...(issue.value?.articles ?? []).map((a) => a.section.name), 'Picadito'])]
const heroes: { id: HeroLayout; name: string }[] = [{ id: 'flag', name: 'Bandera' }, { id: 'split', name: 'Foto arriba' }, { id: 'photo', name: 'Solo foto' }]
const accents: { id: Accent; name: string; color: string }[] = [{ id: 'red', name: 'Rojo', color: '#e3262e' }, { id: 'green', name: 'Verde', color: '#19a463' }, { id: 'white', name: 'Blanco', color: '#ffffff' }]
const lines = computed(() => form.lines.split('\n').map((l) => l.trim()).filter(Boolean))
const number = base.issue?.order ?? 1
const inlineAds = computed(() => Math.min(2, ads.value.filter((a) => a.placements.includes('article-inline')).length))
const PLACEHOLDER = NO_PHOTO

/** The article as the album and the stickers see it, from the form. */
const summary = computed<ArticleSummary>(() => ({
  slug: base.slug || 'nuevo',
  title: form.title || 'Título del artículo',
  dek: form.dek,
  section: { name: form.section || 'Sección', slug: '' },
  issue: base.issue,
  hero: { url: form.photo || PLACEHOLDER, alt: form.alt },
  layout: { hero: form.hero, accent: form.accent, headlineLines: lines.value },
  sticker: { title: form.stickerTitle || undefined, crop: form.crop },
}))
const autoTitle = computed(() => stickerTitle({ ...summary.value, sticker: undefined }))

function choose(e: Event) {
  const file = (e.target as HTMLInputElement).files?.[0]
  if (!file) return
  form.photo = URL.createObjectURL(file)
  form.alt = ''
  show('Foto lista para revisar. En el CMS real se sube y se adapta sola a cada pantalla.')
}

const problems = computed(() => [
  !form.title.trim() && 'Falta el título.',
  !form.photo && 'Falta la foto principal.',
  form.photo && !form.alt.trim() && 'Falta describir la foto para quien no puede verla.',
  !blocks.value.some((b) => b.kind === 'p' && b.text.trim()) && 'El artículo todavía no tiene texto.',
].filter(Boolean) as string[])
function publish() {
  if (problems.value.length) return show(problems.value[0]!)
  show(isNew ? 'En el CMS real, el artículo y su figurita aparecerían ahora en el álbum.' : 'En el CMS real, los cambios estarían en el sitio en segundos.')
}
</script>

<template>
  <PanelShell :title="isNew ? 'Nuevo artículo' : 'Editar artículo'" :back="{ to: '/panel', label: `Edición ${issue?.number}` }">
    <template #actions>
      <button type="button" class="btn" @click="show('Borrador guardado. (En esta demostración no se guarda nada.)')">Guardar borrador</button>
      <a v-if="!isNew" :href="`/articulos/${base.slug}`" target="_blank" rel="noopener" class="btn">Ver en el sitio</a>
      <button type="button" class="btn btn--go" @click="publish">Publicar</button>
    </template>

    <div class="cols">
      <div class="cols__form">
        <section class="card">
          <PanelField v-slot="{ id }" label="Título" :count="form.title.length" :max="90"><input :id="id" v-model="form.title"></PanelField>
          <PanelField v-slot="{ id }" label="Bajada" hint="Una o dos frases. También es el texto que se ve al compartir el enlace." :count="form.dek.length" :max="200"><textarea :id="id" v-model="form.dek" /></PanelField>
          <div class="two">
            <PanelField v-slot="{ id }" label="Sección"><select :id="id" v-model="form.section"><option v-for="s in sections" :key="s">{{ s }}</option></select></PanelField>
            <PanelField v-slot="{ id }" label="Fecha"><input :id="id" v-model="form.date" type="date"></PanelField>
          </div>
          <div class="two">
            <PanelField v-slot="{ id }" label="Autor"><input :id="id" v-model="form.author" placeholder="Nombre"></PanelField>
            <PanelField v-slot="{ id }" label="Rol"><input :id="id" v-model="form.role" placeholder="Periodista, fotógrafo…"></PanelField>
          </div>
        </section>

        <section class="card">
          <h2>Foto principal</h2>
          <div class="hero-photo">
            <img v-if="form.photo" :src="form.photo" alt="">
            <div>
              <label class="btn">{{ form.photo ? 'Cambiar foto' : 'Subir foto' }}<input type="file" accept="image/*" class="visually-hidden" @change="choose"></label>
              <p class="small">Mejor vertical, de 1600 px o más. En el sitio flamea como una bandera.</p>
            </div>
          </div>
          <PanelField v-slot="{ id }" label="Descripción de la foto" hint="La leen quienes usan lector de pantalla, y Google."><input :id="id" v-model="form.alt"></PanelField>
        </section>

        <section class="card">
          <h2>Portada del artículo</h2>
          <div class="choice" role="radiogroup" aria-label="Diseño de la portada">
            <button v-for="h in heroes" :key="h.id" type="button" role="radio" :aria-checked="form.hero === h.id" @click="form.hero = h.id">{{ h.name }}</button>
          </div>
          <div class="choice" role="radiogroup" aria-label="Color de acento">
            <button v-for="a in accents" :key="a.id" type="button" role="radio" :aria-checked="form.accent === a.id" @click="form.accent = a.id"><i :style="{ background: a.color }" />{{ a.name }}</button>
          </div>
          <PanelField v-slot="{ id }" label="Renglones del titular" hint="Uno por línea; se alternan ancho y angosto. Vacío: el sitio los corta solo."><textarea :id="id" v-model="form.lines" :placeholder="summary.title" /></PanelField>
        </section>

        <section class="card">
          <h2>Figurita del álbum</h2>
          <div class="sticker-ed">
            <PanelCrop v-model="form.crop" :photo="form.photo || PLACEHOLDER" />
            <div>
              <PanelField v-slot="{ id }" label="Título corto" :hint="`Vacío: usa “${autoTitle}”.`" :count="form.stickerTitle.length" :max="24"><input :id="id" v-model="form.stickerTitle"></PanelField>
              <p class="small">Las portadas suelen traer texto encima. Toca la foto para centrar la figurita en una parte limpia.</p>
            </div>
          </div>
        </section>

        <section class="card">
          <div class="body-head">
            <h2>Texto</h2>
            <span class="small">{{ blocks.length }} bloques, {{ readingMinutes(blocks) }} min de lectura</span>
          </div>
          <PanelBody v-model="blocks" :ads="inlineAds" />
        </section>
      </div>

      <aside class="cols__preview" aria-label="Vista previa">
        <div class="sticky">
          <p class="preview-label">Así se verá en el teléfono</p>
          <PanelHeadline :title="form.title" :lines="lines" :section="form.section" :photo="form.photo || PLACEHOLDER" :hotspot="form.hotspot" :hero="form.hero" :accent="form.accent" />
          <div class="mini">
            <div class="mini__sticker">
              <p class="preview-label">Figurita</p>
              <AlbumSticker :article="summary" :number="number" />
            </div>
            <div class="mini__share">
              <p class="preview-label">Al compartir</p>
              <div class="share">
                <img v-if="form.photo" :src="form.photo" alt="">
                <p class="share__site">cabala-demo.vercel.app</p>
                <p class="share__title">{{ form.title || 'Título del artículo' }}</p>
                <p class="share__dek">{{ form.dek }}</p>
              </div>
            </div>
          </div>
        </div>
      </aside>
    </div>
  </PanelShell>
</template>

<style scoped>
.cols { display: grid; grid-template-columns: minmax(0, 1fr) 340px; gap: 28px; align-items: start; }
.cols__preview .sticky { position: sticky; top: 16px; }
.two { display: grid; grid-template-columns: 1fr 1fr; gap: 0 14px; margin-top: 16px; }
.two :deep(.field + .field) { margin-top: 0; }
.small { margin: 6px 0 0; color: var(--p-mute); font-size: 0.8125rem; }
.hero-photo { display: flex; gap: 16px; align-items: flex-start; margin-bottom: 16px; }
.hero-photo img { width: 120px; aspect-ratio: 3 / 4; object-fit: cover; border-radius: 6px; }
.choice { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 14px; }
.choice button { display: inline-flex; align-items: center; gap: 7px; padding: 8px 14px; border: 1px solid var(--p-line); border-radius: 6px; background: #fff; color: var(--p-ink); font: 600 0.875rem / 1 var(--font-body); cursor: pointer; }
.choice button[aria-checked='true'] { border-color: var(--p-ink); background: var(--p-ink); color: #fff; }
.choice i { width: 14px; height: 14px; border-radius: 50%; box-shadow: 0 0 0 1px #0004; }
.sticker-ed { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 18px; align-items: start; }
.body-head { display: flex; justify-content: space-between; align-items: baseline; gap: 12px; }
.preview-label { margin: 0 0 8px; color: var(--p-mute); font-size: 0.75rem; font-weight: 700; }
.mini { display: grid; grid-template-columns: 120px 1fr; gap: 14px; margin-top: 18px; }
.mini__sticker :deep(.sticker) { width: 120px; box-shadow: 0 4px 12px rgb(0 0 0 / 0.25); border-radius: 4px; }
.share { overflow: hidden; border: 1px solid var(--p-line); border-radius: 8px; background: #fff; }
.share img { width: 100%; aspect-ratio: 1.91; object-fit: cover; }
.share p { margin: 0; padding: 0 10px; }
.share .share__site { padding-top: 7px; color: var(--p-mute); font-size: 0.6875rem; }
.share__title { font-weight: 700; font-size: 0.8125rem; line-height: 1.25; }
.share .share__dek { padding-bottom: 9px; color: var(--p-mute); font-size: 0.75rem; line-height: 1.3; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
@media (max-width: 1100px) {
  .cols { grid-template-columns: minmax(0, 1fr); }
  .cols__preview { order: -1; }
  .cols__preview .sticky { position: static; display: grid; grid-template-columns: 220px 1fr; gap: 18px; align-items: start; }
  .mini { margin: 0; grid-template-columns: 110px 1fr; }
}
@media (max-width: 600px) {
  .cols__preview .sticky { grid-template-columns: minmax(0, 1fr); }
  .sticker-ed, .two { grid-template-columns: minmax(0, 1fr); }
  .two :deep(.field + .field) { margin-top: 16px; }
}
</style>
