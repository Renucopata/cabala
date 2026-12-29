/** Geometry of the bookcase, in CSS pixels. Pure, so it can be tested without a browser. */

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
/** 0 to 1 between `a` and `b`, easing at both ends. */
export const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a))
  return t * t * (3 - 2 * t)
}

/** Magazines are drawn at the size they have once taken out, and shrunk to stand on the shelf. */
export const SPINE = 44

export type Room = {
  /** Height of a magazine in the hand and on the shelf. */
  held: number
  stood: number
  /** Distance between spines on the shelf. */
  pitch: number
  /** Where the held one goes, measured from its place at the middle of the shelf. */
  holdX: number
  holdY: number
  /** The width shown, to know which ones are in sight. */
  width: number
}

export const COVER_SHAPE = 640 / 934

/** The shelf's front edge, plus what perspective pushes it down for being nearer than the wall. */
export const boardHeight = (height: number) => 34 + height * 0.04

export function room(width: number, height: number): Room {
  const wide = width >= 860
  const stood = clamp(height * (wide ? 0.25 : 0.2), 96, 200)
  const pitch = clamp(stood * 0.17, 21, 32)
  const board = boardHeight(height)
  // Phones keep a strip under the magazine for its title; wide screens put it beside.
  const free = height - stood - board - (wide ? 84 : 122)
  const held = Math.min(free, (width * (wide ? 0.3 : 0.58)) / COVER_SHAPE)
  const top = wide ? (height - stood - board - held) / 2 : 12
  return {
    held, stood, pitch, width,
    holdX: wide ? -held * COVER_SHAPE * 0.62 : 0,
    // From the bottom edge standing on the board to the bottom edge held up.
    holdY: -(height - board - top - held),
  }
}

export type Pose = { x: number; y: number; z: number; turn: number; lean: number; scale: number; thick: number }

/**
 * Where a magazine is. `d` is its distance from the middle of the shelf, counted
 * in magazines; `out` is how far it has been taken out, from 0 to 1; `peek` is
 * how much a finger is tipping it.
 * Taking one out has three overlapping moves: up and towards you until it clears
 * its neighbours, then across to your hand, turning to show the cover.
 */
export function pose(d: number, out: number, peek: number, r: Room): Pose {
  const small = r.stood / r.held
  const pull = smooth(0, 0.42, out)
  const carry = smooth(0.2, 1, out)
  const turn = smooth(0.3, 0.96, out)
  const rowX = d * r.pitch
  return {
    x: rowX + (r.holdX - rowX) * carry,
    y: -r.stood * 0.12 * peek * (1 - pull) - r.stood * 0.55 * pull * (1 - carry) + r.holdY * carry,
    z: 26 * peek * (1 - carry) + 150 * Math.sin(Math.PI * clamp(out)) * 0.9 + 40 * carry,
    turn: -76 * turn,
    lean: 7 * peek * (1 - carry) + 9 * Math.sin(Math.PI * clamp(out)),
    scale: small + (1 - small) * carry,
    // On the shelf the spine fills its place; in the hand it is as thin as a magazine.
    thick: (r.pitch - 1.5) / SPINE + (0.34 - (r.pitch - 1.5) / SPINE) * carry,
  }
}

/** How much the passing finger tips a magazine: only the nearest two or three. */
export const ripple = (d: number) => Math.exp(-d * d * 0.9)

/** Where a flick ends: `v` in magazines per second. */
export const flickTo = (pos: number, v: number, count: number) =>
  clamp(Math.round(pos + clamp(v, -90, 90) * 0.32), 0, count - 1)

/** Frame-rate independent approach to a target. */
export const approach = (from: number, to: number, rate: number, dt: number) => to + (from - to) * Math.exp(-rate * dt)
