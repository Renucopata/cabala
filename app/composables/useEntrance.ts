let current: { promise: Promise<void>; resolve: () => void } | null = null

/**
 * True while the album zoom still covers the article it is opening, so the
 * article's own entrance can wait until it can be seen.
 */
export function useEntrance() {
  return {
    active: () => current !== null,
    done: () => current?.promise ?? Promise.resolve(),
    begin() {
      let resolve = () => {}
      const promise = new Promise<void>((r) => (resolve = r))
      current = { promise, resolve }
    },
    finish() {
      current?.resolve()
      current = null
    },
  }
}
