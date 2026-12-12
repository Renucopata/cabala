import { parsePlaced, placedKey } from '~/utils/album'

/**
 * Which stickers the reader has already stuck in an issue's album. Remembered on
 * the device; if storage is blocked it just lasts for the visit.
 */
export function usePlacedStickers(issue: number | string, slugs: string[]) {
  const placed = useState<string[]>(placedKey(issue), () => [])

  const save = () => {
    try { localStorage.setItem(placedKey(issue), JSON.stringify(placed.value)) } catch { /* private mode */ }
  }
  const load = () => {
    try {
      const stored = parsePlaced(localStorage.getItem(placedKey(issue)), slugs)
      placed.value = [...new Set([...stored, ...placed.value])]
    } catch { /* private mode */ }
  }
  function place(slug: string) {
    if (!slugs.includes(slug) || placed.value.includes(slug)) return
    placed.value = [...placed.value, slug]
    save()
  }
  function clear() {
    placed.value = []
    save()
  }

  // After hydration, so the server and the first client render agree.
  onMounted(load)
  return { placed, place, clear }
}
