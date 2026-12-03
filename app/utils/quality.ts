export type Quality = 'high' | 'low' | 'off'

export type QualityInput = {
  /** detect-gpu tier 0–3, or null when detection failed */
  gpuTier: number | null
  reducedMotion: boolean
  saveData: boolean
  /** Instagram / Facebook in-app browser */
  inApp: boolean
}

export function pickQuality({ gpuTier, reducedMotion, saveData, inApp }: QualityInput): Quality {
  if (reducedMotion || saveData) return 'off'
  if (gpuTier === null) return 'low'
  if (gpuTier <= 0) return 'off'
  if (gpuTier === 1) return 'low'
  if (gpuTier === 2) return inApp ? 'low' : 'high'
  return 'high'
}

export const isInAppBrowser = (ua: string) => /Instagram|FBAN|FBAV|FB_IAB|Line\//i.test(ua)
