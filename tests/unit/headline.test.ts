import { describe, it, expect } from 'vitest'
import { splitHeadline } from '../../app/utils/headline'

describe('splitHeadline', () => {
  it('uses the part before the first comma as the headline, one word per line', () => {
    expect(splitHeadline('Leonardo Vaca, velocidad, entrega y perseverancia')).toEqual({
      lines: ['Leonardo', 'Vaca'],
      rest: 'velocidad, entrega y perseverancia',
    })
  })

  it('packs a comma-less title into at most 3 short lines', () => {
    const r = splitHeadline('DIEZ AÑOS DE NOCHES GLORIOSAS')
    expect(r.rest).toBeNull()
    expect(r.lines.length).toBeLessThanOrEqual(3)
    expect(r.lines.join(' ')).toBe('DIEZ AÑOS DE NOCHES GLORIOSAS')
    for (const l of r.lines) if (l.includes(' ')) expect(l.length).toBeLessThanOrEqual(12)
  })

  it('returns an editor override as-is', () => {
    expect(splitHeadline('Leonardo Vaca, velocidad', ['Leo', 'Vaca'])).toEqual({ lines: ['Leo', 'Vaca'], rest: null })
  })

  it('handles a single very long word without throwing', () => {
    expect(splitHeadline('Superclásicoboliviano')).toEqual({ lines: ['Superclásicoboliviano'], rest: null })
  })

  it('ignores an empty override', () => {
    expect(splitHeadline('Tomás Rincón, el General vinotinto', []).lines).toEqual(['Tomás', 'Rincón'])
  })
})
