export type Point = { x: number; y: number }
export type ShotResult = 'goal' | 'save' | 'miss'

/** The scene is drawn in a 400 x 500 box. Inner edges of the goal: */
export const GOAL = { left: 50, right: 350, top: 122, bottom: 262 }
export const BALL: Point = { x: 200, y: 424 }
/** How far from his middle the keeper stops a ball. */
const REACH = 46

const clamp = (min: number, max: number, v: number) => Math.min(max, Math.max(min, v))

/**
 * Where a flick sends the ball, or null when it was not a shot. Its direction is
 * followed on screen; its speed sets the height. `ms` is how long it took.
 */
export function aimFromFlick(ball: Point, move: Point, ms: number): Point | null {
  if (move.y > -24) return null
  const speed = -move.y / Math.max(ms, 30) // scene units per ms
  const y = clamp(GOAL.top - 40, GOAL.bottom - 18, GOAL.bottom - speed * 92)
  return { x: clamp(-30, 430, ball.x + (move.x / -move.y) * (ball.y - y)), y }
}

/** The keeper guesses: right about one time in three, otherwise he dives elsewhere. */
export function keeperDive(aim: Point, random: () => number = Math.random): number {
  const inside = clamp(GOAL.left + 45, GOAL.right - 45, aim.x)
  if (random() < 0.34) return inside
  const side = aim.x > 200 ? -1 : 1
  return 200 + side * (50 + random() * 55)
}

export function resolveShot(aim: Point, keeperX: number): ShotResult {
  if (aim.x < GOAL.left + 4 || aim.x > GOAL.right - 4 || aim.y < GOAL.top + 4) return 'miss'
  return Math.abs(aim.x - keeperX) < REACH ? 'save' : 'goal'
}
