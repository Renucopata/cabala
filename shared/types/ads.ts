export type Sponsor = {
  slug: string
  name: string
  /** Only when the sponsor has supplied it. Until then the name is set in type. */
  logo?: { url: string; alt: string }
  /** `base` fills the ad, `ink` is text on it, `accent` is the button and the highlights. */
  colors: { base: string; ink: string; accent: string; accentInk: string }
}

export type AdPlacement = 'album-board' | 'album-sticker' | 'article-inline' | 'article-board'

type AdBase = {
  id: string
  sponsor: Sponsor
  /** Demo ads say so on their label. */
  isExample: boolean
  placements: AdPlacement[]
  /** Article slugs. Empty or missing means any article. */
  articles?: string[]
  /** Short line for the LED board. */
  board: string
  title: string
  text: string
  /** Without a `url`, the button explains that this is an example. */
  cta: { label: string; url?: string }
}

/** Flick a ball past the keeper; three shots fill a savings ball that opens into a card. */
export type PenaltyAd = AdBase & { template: 'penalty'; penalty: { win: string; lose: string; cardText: string } }
/** Rub the frost off to reveal the product. */
export type ScratchAd = AdBase & { template: 'scratch'; scratch: { hint: string; reveal: string } }
/** Tap a colour to repaint the product. */
export type ColorsAd = AdBase & { template: 'colors'; colors: { hint: string; swatches: { name: string; value: string }[] } }

/** A sponsor can reuse any template; a new idea means adding one here and in AdUnit.vue. */
export type Ad = PenaltyAd | ScratchAd | ColorsAd
