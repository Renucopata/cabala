import { describe, expect, it } from 'vitest'
import { boardHeight, COVER_SHAPE, flickTo, pose, room, SPINE } from '../../app/utils/bookcase'

const sizes = [[360, 500], [375, 660], [768, 860], [1280, 600], [1440, 780], [1920, 960]] as const

describe('bookcase', () => {
  it.each(sizes)('fits the magazine in hand at %ix%i', (w, h) => {
    const r = room(w, h)
    const p = pose(0, 1, 0, r)
    const half = (r.held * COVER_SHAPE) / 2
    expect(r.held).toBeGreaterThan(r.stood)
    expect(p.x - half).toBeGreaterThan(-w / 2)
    expect(p.x + half).toBeLessThan(w / 2)
    // Held above the board, and below the top edge.
    expect(-p.y + boardHeight(h) + r.held).toBeLessThanOrEqual(h)
  })
  it('stands exactly in its place when put back', () => {
    const r = room(375, 660)
    const p = pose(3, 0, 0, r)
    expect(p).toMatchObject({ x: 3 * r.pitch, z: 0 })
    expect(p.y + p.turn + p.lean).toBeCloseTo(0)
    expect(p.scale * r.held).toBeCloseTo(r.stood)
    expect(p.thick * SPINE).toBeCloseTo(r.pitch - 1.5)
  })
  it('clears its neighbours before it turns', () => {
    const r = room(1440, 780)
    for (let out = 0; out <= 1; out += 0.02) {
      const p = pose(0, out, 0, r)
      if (p.turn < -12) expect(-p.y).toBeGreaterThan(r.stood * 0.4)
    }
  })
  it('stops a flick on a magazine, never past the ends', () => {
    expect(flickTo(10.4, 0, 109)).toBe(10)
    expect(flickTo(10, 20, 109)).toBe(16)
    expect(flickTo(2, -80, 109)).toBe(0)
    expect(flickTo(107, 400, 109)).toBe(108)
  })
})
