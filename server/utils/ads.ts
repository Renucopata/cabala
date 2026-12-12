import type { Ad, Sponsor } from '#shared/types/ads'

type StoredAd = Omit<Ad, 'sponsor'> & { sponsor: string }

/** The ads an issue has booked, in its own order, each with its sponsor. */
export async function getIssueAds(issue: number): Promise<Ad[]> {
  const meta = await useStorage('assets:issues').getItem<{ ads?: string[] }>(`${issue}.json`)
  const ads = await Promise.all(
    (meta?.ads ?? []).map(async (id) => {
      const ad = await useStorage('assets:ads').getItem<StoredAd>(`${id}.json`)
      const sponsor = ad && (await useStorage('assets:sponsors').getItem<Sponsor>(`${ad.sponsor}.json`))
      return sponsor ? ({ ...ad, sponsor } as Ad) : null
    }),
  )
  return ads.filter((a): a is Ad => a !== null)
}
