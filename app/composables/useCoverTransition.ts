/**
 * Opens an edition with its cover travelling from where it was picked to its
 * place on the page, using the browser's own view transitions. Browsers without
 * them, and readers who prefer less motion, simply change page.
 */
export function useCoverTransition() {
  const nuxt = useNuxtApp()

  return async function open(id: string, cover?: HTMLElement | null) {
    const path = `/ediciones/${id}`
    const go = () => nuxt.runWithContext(() => navigateTo(path))
    if (!cover || !document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) return go()

    await preloadRouteComponents(path).catch(() => {})
    cover.style.setProperty('view-transition-name', 'portada')
    const transition = document.startViewTransition(async () => {
      const shown = new Promise<void>((resolve) => { nuxt.hooks.hookOnce('page:finish', () => resolve()) })
      await go()
      // The screen is frozen meanwhile, so never wait long for a slow connection.
      await Promise.race([shown, new Promise((r) => setTimeout(r, 1500))])
      await nextTick()
    })
    await transition.finished.catch(() => {})
    cover.style.removeProperty('view-transition-name')
  }
}

/** Clicks meant for a new tab or window are left to the browser. */
export const plainClick = (e: MouseEvent) => !(e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || e.button !== 0)
