<script setup lang="ts">
import type { ArticleSummary } from '#shared/types/content'
import { cropStyle, stickerTitle } from '~/utils/album'
import { PLACEMENTS, TEMPLATES } from '~/utils/panel-ads'

const { data: issue } = await useIssue('latest')
const { data: ads } = await useIssueAds(issue.value?.number ?? 0)
const { show } = usePanelToast()
const articles = ref<ArticleSummary[]>([...(issue.value?.articles ?? [])])
const date = computed(() => issue.value && new Date(`${issue.value.date}T12:00:00`).toLocaleDateString('es-BO', { month: 'long', year: 'numeric' }))

function move(i: number, d: -1 | 1) {
  const list = [...articles.value]
  const [a] = list.splice(i, 1)
  list.splice(i + d, 0, a!)
  articles.value = list
  show('Orden cambiado. En el álbum, cada figurita toma el número de su lugar.')
}
const where = (ids: string[]) => PLACEMENTS.filter((p) => ids.includes(p.id)).map((p) => p.name).join(', ')
const template = (id: string) => TEMPLATES.find((t) => t.id === id)?.name
</script>

<template>
  <PanelShell :title="`Edición ${issue?.number}: ${issue?.title}`">
    <template #actions>
      <button type="button" class="btn" @click="show('En el CMS real, esto crea la edición 109 con su álbum vacío.')">Nueva edición</button>
      <button type="button" class="btn btn--go" @click="show('En el CMS real, esto publica la edición y su álbum en el sitio.')">Publicar edición</button>
    </template>

    <p class="lead">{{ date }}. {{ articles.length }} artículos, así que el álbum tiene {{ articles.length }} espacios. {{ ads?.length ?? 0 }} anuncios.</p>

    <section class="card">
      <div class="card__head">
        <h2>Artículos, en el orden del álbum</h2>
        <NuxtLink to="/panel/articulos/nuevo" class="btn btn--small">Nuevo artículo</NuxtLink>
      </div>
      <ol class="rows">
        <li v-for="(a, i) in articles" :key="a.slug" class="row">
          <span class="row__num">{{ i + 1 }}</span>
          <span class="row__thumb"><NuxtImg :src="a.hero.url" alt="" width="96" format="webp" :style="cropStyle(a.sticker?.crop)" /></span>
          <span class="row__main">
            <NuxtLink :to="`/panel/articulos/${a.slug}`" class="row__title">{{ a.title }}</NuxtLink>
            <span class="row__meta">{{ a.section.name }}. Figurita: “{{ stickerTitle(a) }}”</span>
          </span>
          <span class="pill pill--live">Publicado</span>
          <span class="row__move">
            <button type="button" :disabled="i === 0" :aria-label="`Subir ${a.title}`" @click="move(i, -1)">↑</button>
            <button type="button" :disabled="i === articles.length - 1" :aria-label="`Bajar ${a.title}`" @click="move(i, 1)">↓</button>
          </span>
        </li>
      </ol>
    </section>

    <section class="card">
      <div class="card__head">
        <h2>Anuncios de esta edición</h2>
        <NuxtLink to="/panel/anuncios/nuevo" class="btn btn--small">Nuevo anuncio</NuxtLink>
      </div>
      <ol class="rows">
        <li v-for="ad in ads" :key="ad.id" class="row">
          <span class="row__chip" :style="{ background: ad.sponsor.colors.base, color: ad.sponsor.colors.ink }">{{ ad.sponsor.name }}</span>
          <span class="row__main">
            <NuxtLink :to="`/panel/anuncios/${ad.id}`" class="row__title">{{ ad.title }}</NuxtLink>
            <span class="row__meta">Juego: {{ template(ad.template) }}. {{ where(ad.placements) }}</span>
          </span>
          <span class="pill" :class="ad.isExample ? 'pill--demo' : 'pill--live'">{{ ad.isExample ? 'Ejemplo' : 'Activo' }}</span>
        </li>
      </ol>
      <p class="note">El primer anuncio de la lista tiene prioridad. Dentro de los artículos, los patrocinadores se turnan.</p>
    </section>
  </PanelShell>
</template>

<style scoped>
.lead { margin: -10px 0 20px; color: var(--p-mute); }
.lead::first-letter { text-transform: uppercase; }
.card__head { display: flex; justify-content: space-between; align-items: center; gap: 12px; margin-bottom: 8px; }
.card__head h2 { margin: 0 !important; }
.rows { margin: 0; padding: 0; list-style: none; }
.row { display: flex; align-items: center; gap: 14px; padding: 12px 0; border-top: 1px solid var(--p-line); }
.row:first-child { border-top: 0; }
.row__num { width: 1.6em; font: 900 1.375rem / 1 var(--font-display); font-stretch: 60%; text-align: center; }
.row__thumb { position: relative; flex: none; width: 42px; aspect-ratio: 3 / 4; overflow: hidden; border-radius: 3px; background: #ccc; }
.row__thumb img { position: absolute; max-width: none; object-fit: cover; }
.row__main { display: grid; flex: 1; min-width: 0; }
.row__title { color: var(--p-ink); font-weight: 700; text-decoration: none; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.row__title:hover { text-decoration: underline; }
.row__meta { color: var(--p-mute); font-size: 0.8125rem; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.row__chip { flex: none; display: grid; place-items: center; width: 78px; height: 34px; border-radius: 4px; font: 900 0.875rem / 1 var(--font-display); font-stretch: 110%; }
.row__move { display: flex; gap: 2px; }
.row__move button { width: 32px; height: 32px; border: 1px solid var(--p-line); border-radius: 5px; background: #fff; color: var(--p-ink); cursor: pointer; }
.row__move button:disabled { opacity: 0.35; cursor: default; }
.pill { flex: none; padding: 3px 9px; border-radius: 99px; font-size: 0.75rem; font-weight: 700; }
.pill--live { background: #d6efe0; color: #0a653a; }
.pill--demo { background: #fff0bd; color: #7a5b00; }
.note { margin: 12px 0 0; color: var(--p-mute); font-size: 0.8125rem; }
@media (max-width: 560px) { .pill { display: none; } .row { gap: 10px; } }
</style>
