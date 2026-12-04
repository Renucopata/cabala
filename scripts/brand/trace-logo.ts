/**
 * Vectorise public/brand/logo.png into app/brand/logo-paths.ts:
 * the ball as one path, and the wordmark as one path per letter (CÁBALA),
 * all in the PNG's own coordinate system so they line up exactly.
 * Run: pnpm tsx scripts/brand/trace-logo.ts
 */
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { PNG } from 'pngjs'
// @ts-expect-error no types
import potrace from 'potrace'
import { groupGlyphs, type Subpath } from '../../app/utils/intro'

const SRC = 'public/brand/logo.png'
const OUT = 'app/brand/logo-paths.ts'
const png = PNG.sync.read(fs.readFileSync(SRC))
const { width: W, height: H } = png
const alpha = (x: number, y: number) => png.data[(y * W + x) * 4 + 3]!

// Find the empty band between the ball and the wordmark.
const rowInk = Array.from({ length: H }, (_, y) => { let n = 0; for (let x = 0; x < W; x++) if (alpha(x, y) > 128) n++; return n })
let split = -1
for (let y = Math.floor(H * 0.3); y < H * 0.7; y++) if (rowInk[y] === 0) { split = y; break }
if (split < 0) throw new Error('No gap between ball and wordmark')

/** Bilinear alpha, so the upscaled bitmap has smooth edges instead of pixel steps. */
function sample(fx: number, fy: number): number {
  const x0 = Math.max(0, Math.min(W - 2, Math.floor(fx))), y0 = Math.max(0, Math.min(H - 2, Math.floor(fy)))
  const tx = Math.min(1, Math.max(0, fx - x0)), ty = Math.min(1, Math.max(0, fy - y0))
  return alpha(x0, y0) * (1 - tx) * (1 - ty) + alpha(x0 + 1, y0) * tx * (1 - ty) + alpha(x0, y0 + 1) * (1 - tx) * ty + alpha(x0 + 1, y0 + 1) * tx * ty
}

/** Upscaled black-on-white bitmap of rows [y0, y1) for a cleaner trace. */
function region(y0: number, y1: number, scale = 4): string {
  const out = new PNG({ width: W * scale, height: (y1 - y0) * scale })
  for (let y = 0; y < out.height; y++) for (let x = 0; x < out.width; x++) {
    const a = sample(x / scale - 0.5 + 0.5 / scale, y0 + y / scale - 0.5 + 0.5 / scale)
    const v = a > 128 ? 0 : 255, i = (y * out.width + x) * 4
    out.data[i] = out.data[i + 1] = out.data[i + 2] = v; out.data[i + 3] = 255
  }
  const file = path.join(os.tmpdir(), `cabala-logo-${y0}.png`)
  fs.writeFileSync(file, PNG.sync.write(out))
  return file
}

function trace(file: string): Promise<string> {
  return new Promise((res, rej) => potrace.trace(file, { turdSize: 8, optTolerance: 0.3, threshold: 128 }, (e: Error, svg: string) => e ? rej(e) : res(svg)))
}

/** potrace emits absolute M/C/L commands; rescale and offset every number pair. */
function transform(d: string, scale: number, dy: number): string {
  return d.replace(/(-?\d+(?:\.\d+)?)[ ,](-?\d+(?:\.\d+)?)/g, (_, x, y) =>
    `${+(x / scale).toFixed(2)} ${+((+y) / scale + dy).toFixed(2)}`)
}

function subpaths(d: string): Subpath[] {
  return d.split(/(?=M)/).map((s) => s.trim()).filter(Boolean).map((s) => {
    const xs = [...s.matchAll(/(-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?)/g)].map((m) => +m[1]!)
    return { d: s, minX: Math.min(...xs), maxX: Math.max(...xs) }
  })
}

const SCALE = 4
const firstInk = rowInk.findIndex((n) => n > 0)
const lastInk = H - 1 - [...rowInk].reverse().findIndex((n) => n > 0)
const ballSvg = await trace(region(firstInk, split, SCALE))
const wordSvg = await trace(region(split, lastInk + 1, SCALE))
const pathD = (svg: string) => [...svg.matchAll(/ d="([^"]+)"/g)].map((m) => m[1]).join(' ')

const ball = transform(pathD(ballSvg), SCALE, firstInk)
const word = transform(pathD(wordSvg), SCALE, split)
const wordSubs = subpaths(word)
const groups = groupGlyphs(wordSubs, 0).map((d) => {
  const xs = subpaths(d)
  return { d, x0: Math.min(...xs.map((p) => p.minX)), x1: Math.max(...xs.map((p) => p.maxX)) }
})

// Letters welded together in the original artwork (the final "LA") come out as
// one shape: split a too-wide group at its thinnest ink column and clip each half.
const avg = groups.reduce((n, g) => n + g.x1 - g.x0, 0) / groups.length
const colInk = (x: number) => { let n = 0; for (let y = split; y <= lastInk; y++) if (alpha(Math.round(x), y) > 128) n++; return n }
const letters: { d: string; x0: number; x1: number }[] = []
for (const g of groups) {
  if (g.x1 - g.x0 < avg * 1.4) { letters.push(g); continue }
  let best = g.x0, min = Infinity
  for (let x = g.x0 + (g.x1 - g.x0) * 0.3; x < g.x0 + (g.x1 - g.x0) * 0.7; x++) { const n = colInk(x); if (n < min) { min = n; best = x } }
  letters.push({ d: g.d, x0: g.x0, x1: Math.round(best) }, { d: g.d, x0: Math.round(best), x1: g.x1 })
}
console.log(`ball rows ${firstInk}-${split}, wordmark rows ${split}-${lastInk}, letters: ${letters.map((l) => `${l.x0.toFixed(0)}-${l.x1.toFixed(0)}`).join(' ')}`)
if (letters.length !== 6) throw new Error(`Expected 6 letters (CÁBALA), got ${letters.length}`)

const ballBox = (() => { const s = subpaths(ball); return { minX: Math.min(...s.map((p) => p.minX)), maxX: Math.max(...s.map((p) => p.maxX)), minY: firstInk, maxY: split } })()
fs.mkdirSync(path.dirname(OUT), { recursive: true })
fs.writeFileSync(OUT, `// Generated by scripts/brand/trace-logo.ts from ${SRC}. Do not edit by hand.
export const LOGO_VIEWBOX = '0 0 ${W} ${H}'
export const BALL_BOX = ${JSON.stringify(ballBox)}
export const BALL_PATH = ${JSON.stringify(ball)}
export const WORD_BOX = ${JSON.stringify({ minY: split, maxY: lastInk + 1 })}
/** C, Á, B, A, L, A, left to right. Draw \`d\` clipped to [x0, x1] (L and A share one welded shape). */
export const LETTERS: { d: string; x0: number; x1: number }[] = ${JSON.stringify(letters.map((l) => ({ ...l, x0: +l.x0.toFixed(1), x1: +l.x1.toFixed(1) })), null, 2)}
`)
console.log(`wrote ${OUT}`)
