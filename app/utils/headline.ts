export type SplitHeadline = { lines: string[]; rest: string | null }

const MAX_LINE = 12
const MAX_LINES = 3

function pack(words: string[], maxLen: number): string[] {
  const lines: string[] = []
  for (const w of words) {
    const last = lines.at(-1)
    if (last !== undefined && (last + ' ' + w).length <= maxLen) lines[lines.length - 1] = last + ' ' + w
    else lines.push(w)
  }
  return lines
}

/**
 * Splits a title into the big Tribuna headline lines (alternating wide and
 * condensed) plus an optional remainder that is shown as a subtitle.
 * "Leonardo Vaca, velocidad…" → lines ["Leonardo", "Vaca"], rest "velocidad…".
 */
export function splitHeadline(title: string, override?: string[]): SplitHeadline {
  if (override?.length) return { lines: override, rest: null }

  const commaAt = title.indexOf(',')
  const head = commaAt > 0 ? title.slice(0, commaAt).trim() : title.trim()
  const headWords = head.split(/\s+/)

  if (commaAt > 0 && headWords.length <= MAX_LINES) {
    return { lines: headWords, rest: title.slice(commaAt + 1).trim() || null }
  }

  const words = title.trim().split(/\s+/)
  if (words.length <= MAX_LINES && words.every((w) => w.length > MAX_LINE / 2)) return { lines: words, rest: null }

  let lines = pack(words, MAX_LINE)
  // Too many lines: widen the limit until it fits in MAX_LINES.
  for (let max = MAX_LINE + 4; lines.length > MAX_LINES; max += 4) lines = pack(words, max)
  return { lines, rest: null }
}
