import type { FlagPlane } from '~/webgl/FlagPlane'

type Options = { strength: number; objectPosition?: { x: number; y: number } }

/**
 * Attaches a waving WebGL plane to an <img> once the stage exists and the
 * image has loaded. The <img> is hidden only after the plane has drawn.
 */
export function useFlagImage(img: Ref<HTMLImageElement | null>, opts: Options) {
  const { stage } = useStage()
  let plane: FlagPlane | null = null

  const attach = () => {
    const el = img.value
    const s = stage.value
    if (!el || !s || plane) return
    const add = () => {
      if (plane || !stage.value) return
      plane = stage.value.add(el, { ...opts, onReady: () => (el.dataset.gl = 'on') })
    }
    if (el.complete && el.naturalWidth) add()
    else el.addEventListener('load', add, { once: true })
  }

  onMounted(() => {
    watch([stage, img], attach, { immediate: true })
  })

  onBeforeUnmount(() => {
    if (plane && stage.value) stage.value.remove(plane)
    plane = null
    if (img.value) delete img.value.dataset.gl
  })
}
