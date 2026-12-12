import type { AdPlacement } from '#shared/types/ads'

export type AdEventName = 'impression' | 'open' | 'interact' | 'complete' | 'click'
export type AdEvent = { ad: string; placement: AdPlacement; event: AdEventName; at: number }

const KEY = 'cabala:ads'
export const AD_LOG_MAX = 300

/** Adds an event to the log kept on the reader's device. Never throws. */
export function recordAdEvent(storage: Pick<Storage, 'getItem' | 'setItem'>, event: AdEvent) {
  try {
    let log: AdEvent[] = []
    try {
      const stored: unknown = JSON.parse(storage.getItem(KEY) ?? '[]')
      if (Array.isArray(stored)) log = stored
    } catch { /* broken data: start again */ }
    storage.setItem(KEY, JSON.stringify([...log, event].slice(-AD_LOG_MAX)))
  } catch { /* storage blocked */ }
}

/**
 * Everything an ad does is reported here and nowhere else. For now it only stays
 * on the device (localStorage `cabala:ads`); connect analytics in this function.
 */
export function trackAd(ad: string, placement: AdPlacement, event: AdEventName) {
  if (typeof window === 'undefined') return
  try { recordAdEvent(window.localStorage, { ad, placement, event, at: Date.now() }) } catch { /* storage blocked */ }
}
