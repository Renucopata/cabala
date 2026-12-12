/** Whether an element is on screen (or within `margin` of it). False on the server. */
export function useInView(el: Ref<HTMLElement | null>, { margin = '0px', threshold = 0 } = {}) {
  const inView = ref(false)
  let io: IntersectionObserver | null = null
  onMounted(() => {
    if (!el.value) return
    io = new IntersectionObserver(([e]) => { inView.value = !!e && e.isIntersecting && e.intersectionRatio >= threshold }, { rootMargin: margin, threshold })
    io.observe(el.value)
  })
  onBeforeUnmount(() => io?.disconnect())
  return inView
}
