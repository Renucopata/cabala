/**
 * Imports the demo articles of issue #108 from the current WordPress site
 * into content/fixtures/<slug>.json. Run with `pnpm import:wp`.
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { randomKey } from '@portabletext/block-tools'
import { normalizeWpPost, type SectionMap, type WpPost } from './normalize'
import type { Article } from '../../shared/types/content'

const API = 'https://www.revista-cabala.com/wp-json/wp/v2'
const ISSUE = 108
const ISSUE_CATEGORY = 6
const DEMO_COUNT = 4

type Override = Partial<Pick<Article, 'layout' | 'sticker'>> & {
  pullQuotes?: { afterParagraph: number; text: string; attribution?: string }[]
}

const getJson = async <T>(url: string): Promise<T> => {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`${res.status} ${url}`)
  return res.json() as Promise<T>
}

async function download(url: string): Promise<string> {
  if (!url.startsWith('http')) return url
  const name = url.split('/').slice(-3).join('-') // 2026-09-10-BDO.jpg
  const res = await fetch(url)
  if (!res.ok) throw new Error(`${res.status} ${url}`)
  await writeFile(`public/media/${name}`, Buffer.from(await res.arrayBuffer()))
  return `/media/${name}`
}

function applyOverride(article: Article, o: Override | undefined): Article {
  if (!o) return article
  const body = [...article.body]
  // Insert from the last position so earlier indexes stay valid.
  for (const q of [...(o.pullQuotes ?? [])].sort((a, b) => b.afterParagraph - a.afterParagraph)) {
    let seen = 0
    const idx = body.findIndex((b) => b._type === 'block' && ++seen === q.afterParagraph)
    body.splice(idx === -1 ? body.length : idx + 1, 0, { _type: 'pullQuote', _key: randomKey(12), text: q.text, ...(q.attribution ? { attribution: q.attribution } : {}) })
  }
  return { ...article, layout: { ...article.layout, ...o.layout }, ...(o.sticker ? { sticker: o.sticker } : {}), body }
}

async function main() {
  const cats = await getJson<{ id: number; name: string; slug: string; parent: number }[]>(`${API}/categories?per_page=100`)
  const sections: SectionMap = Object.fromEntries(cats.filter((c) => c.parent !== 0).map((c) => [c.id, { name: c.name, slug: c.slug }]))

  const posts = await getJson<WpPost[]>(`${API}/posts?per_page=40&after=2026-09-29T00:00:00&before=2026-10-02T00:00:00&_embed`)
  const articles = posts
    .filter((p) => !p.categories.includes(ISSUE_CATEGORY) && p._embedded?.['wp:featuredmedia']?.[0]?.source_url)
    .sort((a, b) => b.content.rendered.length - a.content.rendered.length)
    .slice(0, DEMO_COUNT)

  const overrides: Record<string, Override> = JSON.parse(await readFile(new URL('./demo-overrides.json', import.meta.url), 'utf8').catch(() => '{}'))
  await mkdir('content/fixtures', { recursive: true })

  await mkdir('public/media', { recursive: true })
  for (const [i, post] of articles.entries()) {
    const article = applyOverride(normalizeWpPost(post, sections, ISSUE, i + 1), overrides[post.slug])
    // The WordPress server refuses hotlinked images (403 with a foreign Referer), so keep local copies.
    article.hero.url = await download(article.hero.url)
    for (const b of article.body) if (b._type === 'figure') (b as any).image.url = await download((b as any).image.url)
    await writeFile(`content/fixtures/${article.slug}.json`, JSON.stringify(article, null, 2) + '\n')
    console.log(`${i + 1}. ${article.slug} (${article.section.name}, ${article.body.length} blocks)`)
  }
}

main().catch((e) => { console.error(e); process.exit(1) })
