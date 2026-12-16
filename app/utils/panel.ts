import type { BodyBlock } from '#shared/types/content'
import { adSegments } from './ads'

/** A body block as the panel edits it: one flat shape for every kind. */
export type EditBlock = {
  key: string
  kind: 'p' | 'h2' | 'figure' | 'quote' | 'video'
  text: string
  caption?: string
  image?: string
}

export const BLOCK_NAMES: Record<EditBlock['kind'], string> = {
  p: 'Párrafo',
  h2: 'Subtítulo',
  figure: 'Foto',
  quote: 'Cita destacada',
  video: 'Video',
}

export function toEditBlocks(body: BodyBlock[]): EditBlock[] {
  return body.map((b) => {
    const any = b as Record<string, any>
    if (b._type === 'figure') return { key: b._key, kind: 'figure', text: '', image: any.image?.url, caption: any.caption ?? '' }
    if (b._type === 'pullQuote') return { key: b._key, kind: 'quote', text: any.text ?? '', caption: any.attribution ?? '' }
    if (b._type === 'video') return { key: b._key, kind: 'video', text: any.src ?? '', caption: any.caption ?? '' }
    const text = (any.children ?? []).map((c: { text?: string }) => c.text ?? '').join('')
    return { key: b._key, kind: /^h\d/.test(String(any.style)) ? 'h2' : 'p', text }
  })
}

/** Indexes of the blocks an ad would appear before, as the article page decides them. */
export function adPositions(blocks: EditBlock[], ads: number): number[] {
  const shaped = blocks.map((b) => ({ _type: b.kind === 'p' || b.kind === 'h2' ? 'block' : b.kind, style: b.kind === 'p' ? 'normal' : 'h2' }))
  const cuts: number[] = []
  let at = 0
  for (const seg of adSegments(shaped, ads).slice(0, -1)) cuts.push((at += seg.length))
  return cuts
}

/** Words to minutes, at the pace of a reader on a phone. */
export const readingMinutes = (blocks: EditBlock[]) =>
  Math.max(1, Math.round(blocks.reduce((n, b) => n + (b.text.trim() ? b.text.trim().split(/\s+/).length : 0), 0) / 200))

/** Stand-in for an article that has no photo yet. A real article's photo would read as a real sticker. */
export const NO_PHOTO = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 800"><rect width="600" height="800" fill="#1e2a23"/><path d="M0 560 600 470V800H0Z" fill="#26372d"/><circle cx="300" cy="330" r="64" fill="none" stroke="#5f7a69" stroke-width="10"/><rect x="214" y="282" width="172" height="112" rx="16" fill="none" stroke="#5f7a69" stroke-width="10"/><text x="300" y="470" fill="#9fb5a7" font-family="sans-serif" font-size="34" font-weight="700" text-anchor="middle">Sube la foto principal</text></svg>',
)}`
