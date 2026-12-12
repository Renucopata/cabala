/**
 * Address of a resized photo, for uses outside <NuxtImg>. The quality is explicit
 * because the Vercel provider falls back to 100 (several times the weight).
 */
export function usePhotoUrl() {
  const $img = useImage()
  return (url: string, width: number, format: 'webp' | 'jpeg' = 'webp') => $img(url, { width, format, quality: 72 })
}
