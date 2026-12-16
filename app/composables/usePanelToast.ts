/** One short message at a time at the bottom of the panel. */
export function usePanelToast() {
  const message = useState<string | null>('panel-toast', () => null)
  let timer: ReturnType<typeof setTimeout> | undefined
  function show(text: string) {
    message.value = text
    clearTimeout(timer)
    timer = setTimeout(() => { message.value = null }, 4200)
  }
  return { message, show }
}
