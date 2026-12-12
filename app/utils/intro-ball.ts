import { BALL_BOX } from '~/brand/logo-paths'

/** Width of one wave of the liquid that fills the ball, in logo units. */
export const WAVE = 70
/** Vertical offsets of the liquid when the ball is empty and full. */
export const BALL_EMPTY_Y = BALL_BOX.maxY + 10
export const BALL_FULL_Y = BALL_BOX.minY - 12
export const LIQUIDS = ['#19a463', '#e3262e', '#ffffff']

/** A wavy-topped band, wider than the ball so it can slide sideways. */
export function liquidPath(box: { minX: number; maxX: number }): string {
  const x0 = box.minX - WAVE * 2, x1 = box.maxX + WAVE * 2
  let d = `M ${x0} 0`
  for (let x = x0, i = 0; x < x1; x += WAVE / 2, i++) d += ` Q ${x + WAVE / 4} ${i % 2 ? 7 : -7} ${x + WAVE / 2} 0`
  return `${d} L ${x1} 400 L ${x0} 400 Z`
}
