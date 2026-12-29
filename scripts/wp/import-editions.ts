/**
 * Imports the archive of past editions from the current WordPress site: covers
 * into public/covers/, and titles, dates, editorials, tables of contents and PDF
 * links into content/editions/index.json. Article bodies stay on the old site
 * until the full migration. Run with `pnpm import:editions`; covers already
 * downloaded are kept.
 */
import { access, mkdir, readFile, writeFile } from 'node:fs/promises'
import sharp from 'sharp'
import type { Edition } from '../../shared/types/edition'
import { coverCrop, editionNumber, nearestEdition, parseEditorial, pdfNumber, plain, spineColor } from './editions'

const API = 'https://www.revista-cabala.com/wp-json/wp/v2'
const EDITIONS = 6 // category "Números"
const COVER_STORY = 7 // category "Balón de Oro"
const COVER_WIDTH = 640
const COVER_HEIGHT = 934

type Post = { id: number; date: string; slug: string; link: string; title: { rendered: string }; content?: { rendered: string }; categories: number[]; featured_media: number }
type Media = { id: number; source_url: string; mime_type: string }
type Override = { id?: string; number?: number; title?: string }

/** The old server drops connections under load, so every request gets a few tries. */
async function get(url: string): Promise<Response> {
  for (let attempt = 1; ; attempt++) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(20_000) })
      if (res.status < 500) return res
      throw new Error(`${res.status} ${url}`)
    } catch (e) {
      if (attempt === 4) throw e
      await new Promise((r) => setTimeout(r, attempt * 700))
    }
  }
}

/** The server hides its page counts, so ask until a page comes back empty. */
async function all<T>(query: string): Promise<T[]> {
  const out: T[] = []
  for (let page = 1; ; page += 4) {
    const batch = await Promise.all([0, 1, 2, 3].map(async (i) => {
      const res = await get(`${API}/${query}&per_page=100&page=${page + i}`)
      const body = await res.json()
      if (Array.isArray(body)) return body as T[]
      if (body?.code === 'rest_post_invalid_page_number') return []
      throw new Error(`${res.status} ${query} (page ${page + i})`)
    }))
    out.push(...batch.flat())
    if (batch.some((b) => !b.length)) return out
  }
}

const exists = (path: string) => access(path).then(() => true, () => false)

async function cover(id: string, url: string) {
  const file = `public/covers/${id}.webp`
  if (!(await exists(file))) {
    const res = await get(url)
    if (!res.ok) throw new Error(`${res.status} ${url}`)
    const picture = Buffer.from(await res.arrayBuffer())
    const size = await sharp(picture).metadata()
    const crop = coverCrop(size.width, size.height)
    if (!crop) console.warn(`Cover ${id} has an unknown shape (${size.width}x${size.height}) and was not cropped`)
    const image = sharp(picture).flatten({ background: '#000' })
    // The covers go from 0.68 to 0.69 wide; one shape for all keeps the shelf even.
    await (crop ? image.extract(crop) : image).resize(COVER_WIDTH, COVER_HEIGHT, { fit: 'fill' }).webp({ quality: 80 }).toFile(file)
  }
  const { width, height } = await sharp(file).metadata()
  const pixels = await sharp(file).resize(48, 64, { fit: 'fill' }).removeAlpha().raw().toBuffer()
  return { width, height, ...spineColor(pixels) }
}

async function main() {
  await mkdir('content/editions', { recursive: true })
  await mkdir('public/covers', { recursive: true })
  const overrides: Record<string, Override> = JSON.parse(await readFile(new URL('./edition-overrides.json', import.meta.url), 'utf8'))

  const [cats, posts, articles, pdfs] = await Promise.all([
    all<{ id: number; name: string; parent: number }>('categories?_fields=id,name,parent'),
    all<Post>(`posts?categories=${EDITIONS}&_fields=id,date,slug,link,title,content,categories,featured_media`),
    all<Post>(`posts?categories_exclude=${EDITIONS}&_fields=id,date,slug,link,title,categories,featured_media`),
    all<Media>('media?media_type=application&_fields=id,source_url,mime_type'),
  ])
  const sections = new Map(cats.filter((c) => c.parent).map((c) => [c.id, plain(c.name)]))
  const media: Media[] = []
  const ids = posts.map((p) => p.featured_media)
  for (let i = 0; i < ids.length; i += 50) media.push(...await all<Media>(`media?include=${ids.slice(i, i + 50).join(',')}&_fields=id,source_url,mime_type`))

  const byPost = new Map<Post, Post[]>(posts.map((p) => [p, []]))
  let loose = 0
  for (const a of articles) {
    const home = nearestEdition(a.date, posts)
    if (home) byPost.get(home)!.push(a)
    else loose++
  }

  const editions: Edition[] = []
  const queue = [...posts]
  await Promise.all(Array.from({ length: 6 }, async () => {
    for (let p = queue.shift(); p; p = queue.shift()) {
      const o = overrides[p.slug] ?? {}
      const number = o.number ?? editionNumber(p.title.rendered)
      const id = o.id ?? String(number ?? p.slug)
      const contents = byPost.get(p)!.sort((a, b) => a.date.localeCompare(b.date) || a.id - b.id)
      const story = contents.find((a) => a.categories.includes(COVER_STORY))
      const url = media.find((m) => m.id === p.featured_media)?.source_url
      if (!url) throw new Error(`No cover: ${p.link}`)
      const { width, height, spine, ink } = await cover(id, url)
      const title = o.title ?? (story ? plain(story.title.rendered).replace(/\.$/, '') : `Edición ${id}`)
      const pdf = pdfs.filter((m) => m.mime_type === 'application/pdf' && number !== null && pdfNumber(m.source_url) === number).sort((a, b) => b.id - a.id)[0]?.source_url
      editions.push({
        id, number, title, date: p.date.slice(0, 10),
        cover: { url: `/covers/${id}.webp`, alt: `Portada de Cábala ${number ?? title}`, width, height },
        spine, ink, count: contents.length,
        editorial: parseEditorial(p.content!.rendered),
        ...(pdf ? { pdf } : {}),
        contents: contents.map((a) => ({
          title: plain(a.title.rendered),
          section: sections.get(a.categories.find((c) => sections.has(c)) ?? -1) ?? 'Cábala',
          url: a.link,
        })),
      })
    }
  }))
  editions.sort((a, b) => b.date.localeCompare(a.date))
  await writeFile('content/editions/index.json', JSON.stringify(editions, null, 1) + '\n')

  const numbers = editions.map((e) => e.number).filter((n) => n !== null)
  const missing = Array.from({ length: Math.max(...numbers) }, (_, i) => i + 1).filter((n) => !numbers.includes(n))
  console.log(`${editions.length} editions, ${articles.length - loose} articles placed, ${loose} loose news left out`)
  console.log(`Missing numbers: ${missing.join(', ') || 'none'}`)
  console.log(`Without PDF: ${editions.filter((e) => !e.pdf).map((e) => e.id).join(', ') || 'none'}`)
  console.log(`Without cover story: ${editions.filter((e) => e.title === `Edición ${e.id}`).map((e) => e.id).join(', ') || 'none'}`)
}

main().catch((e) => { console.error(e); process.exit(1) })
