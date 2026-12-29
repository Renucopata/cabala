import { JSDOM } from 'jsdom'
import * as he from 'he'
import { htmlToBlocks, randomKey } from '@portabletext/block-tools'
import { Schema } from '@sanity/schema'
import type { Article, BodyBlock, FigureBlock } from '../../shared/types/content'

export type WpPost = {
  id: number
  date: string
  slug: string
  title: { rendered: string }
  excerpt: { rendered: string }
  content: { rendered: string }
  categories: number[]
  _embedded?: {
    'wp:featuredmedia'?: { source_url: string; alt_text?: string; media_details?: { width?: number; height?: number } }[]
  }
}

export type SectionMap = Record<number, { name: string; slug: string }>

const blockContentType = Schema.compile({
  name: 'cabala',
  types: [{
    type: 'object',
    name: 'doc',
    fields: [{
      name: 'body',
      type: 'array',
      of: [{
        type: 'block',
        styles: [{ title: 'Normal', value: 'normal' }, { title: 'H2', value: 'h2' }, { title: 'H3', value: 'h3' }],
        lists: [{ title: 'Bullet', value: 'bullet' }, { title: 'Number', value: 'number' }],
        marks: {
          decorators: [{ title: 'Strong', value: 'strong' }, { title: 'Emphasis', value: 'em' }],
          annotations: [{ name: 'link', type: 'object', fields: [{ name: 'href', type: 'url' }] }],
        },
      }],
    }],
  }],
}).get('doc').fields.find((f: { name: string }) => f.name === 'body').type

// One parser for everything: a JSDOM window per paragraph runs out of memory on the full archive.
const parser = new (new JSDOM('').window.DOMParser)()
const parseHtml = (html: string) => parser.parseFromString(html, 'text/html')
const plain = (html: string) => he.decode(html.replace(/<[^>]*>/g, '')).replace(/\s+/g, ' ').trim()

const AUTHOR_RE = /^AUTOR:\s*(.+?)(?:\s+[–-]\s+(.+))?$/i

function toDek(excerptHtml: string): string {
  let t = plain(excerptHtml).replace(/\s*\[(…|\.\.\.)\]\s*$/, '').replace(/…$/, '').trim()
  if (t.length <= 160) return t
  t = t.slice(0, 159)
  return t.slice(0, t.lastIndexOf(' ')).replace(/[,;:.]$/, '') + '…'
}

function figureFrom(el: Element, title: string): FigureBlock | null {
  const img = el.tagName === 'IMG' ? el : el.querySelector('img')
  if (!img?.getAttribute('src')) return null
  const num = (v: string | null) => (v && /^\d+$/.test(v) ? Number(v) : undefined)
  const caption = el.querySelector('figcaption')?.textContent?.trim()
  return {
    _type: 'figure',
    _key: randomKey(12),
    image: {
      url: img.getAttribute('src')!,
      alt: img.getAttribute('alt')?.trim() || title,
      width: num(img.getAttribute('width')),
      height: num(img.getAttribute('height')),
    },
    ...(caption ? { caption } : {}),
  }
}

export function normalizeWpPost(post: WpPost, sectionsById: SectionMap, issueNumber: number | null, order: number): Article {
  const title = plain(post.title.rendered)
  const doc = parseHtml(`<body>${post.content.rendered}</body>`)
  const body: BodyBlock[] = []
  let author: Article['author'] = null

  for (const el of Array.from(doc.body.children)) {
    const text = (el.textContent ?? '').replace(/ /g, ' ').trim()
    if (el.tagName === 'FIGURE' || el.tagName === 'IMG' || (el.querySelector('img') && !text)) {
      const fig = figureFrom(el, title)
      if (fig) body.push(fig)
      continue
    }
    if (!text) continue
    const m = !author && text.match(AUTHOR_RE)
    if (m) {
      author = { name: m[1]!.trim(), ...(m[2] ? { role: m[2].trim() } : {}) }
      continue
    }
    const blocks = htmlToBlocks(el.outerHTML, blockContentType, { parseHtml }) as BodyBlock[]
    body.push(...blocks.filter((b: any) => b._type !== 'block' || b.children?.some((c: any) => c.text?.trim())))
  }

  const sectionId = post.categories.find((c) => sectionsById[c])
  const media = post._embedded?.['wp:featuredmedia']?.[0]

  return {
    slug: post.slug,
    title,
    dek: toDek(post.excerpt.rendered),
    publishedAt: post.date,
    section: sectionId !== undefined ? sectionsById[sectionId]! : { name: 'Cábala', slug: 'cabala' },
    issue: issueNumber === null ? null : { number: issueNumber, order },
    author,
    hero: {
      url: media?.source_url ?? '',
      alt: media?.alt_text?.trim() || title,
      width: media?.media_details?.width,
      height: media?.media_details?.height,
    },
    layout: { hero: 'flag', accent: 'red' },
    body,
  }
}
