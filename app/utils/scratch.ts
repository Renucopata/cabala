/** Share (0 to 1) of see-through pixels in RGBA data. */
export function scratchedRatio(rgba: Uint8ClampedArray): number {
  let clear = 0
  for (let i = 3; i < rgba.length; i += 4) if (rgba[i]! < 64) clear++
  return rgba.length ? clear / (rgba.length / 4) : 0
}
