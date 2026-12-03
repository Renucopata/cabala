import type { Stage } from '~/webgl/Stage'
import type { Quality } from '~/utils/quality'

// Client-only singletons: one canvas and one quality decision per page load.
const stage = shallowRef<Stage | null>(null)
const quality = ref<Quality>('off')

export const useStage = () => ({ stage, quality })
