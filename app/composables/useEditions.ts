import type { EditionIndex, EditionPage, EditionSummary } from '#shared/types/edition'

/** Every edition, newest first. */
export const useEditions = () => useFetch<EditionSummary[]>('/api/editions', { key: 'editions', default: () => [] })

export const useEdition = (id: string) => useFetch<EditionPage>(`/api/editions/${id}`, { key: `edition-${id}` })

/** Article titles to search in. Fetched once, the first time a reader searches. */
export function useEditionIndex() {
  const index = useState<EditionIndex>('edition-index', () => ({}))
  let asked = false
  async function load() {
    if (asked || Object.keys(index.value).length) return
    asked = true
    try { index.value = await $fetch<EditionIndex>('/api/editions/search') } catch { asked = false }
  }
  return { index, load }
}
