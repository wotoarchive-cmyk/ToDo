import { useCallback, useEffect, useRef, useState } from 'react'

const PAGE = 'supplements'
const isOpen = (state: unknown) => (state as { page?: string } | null)?.page === PAGE

/** Apertura della pagina, collegata alla cronologia così il tasto "indietro" la chiude */
export function useSupplementsPage() {
  const [open, setOpen] = useState(() => isOpen(window.history.state))

  // history.back() è asincrono: un secondo tocco non deve tornare indietro due volte
  const leaving = useRef(false)

  useEffect(() => {
    const onPop = (e: PopStateEvent) => {
      leaving.current = false
      setOpen(isOpen(e.state))
    }
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])

  const show = useCallback(() => {
    window.history.pushState({ page: PAGE }, '')
    setOpen(true)
  }, [])

  const back = useCallback(() => {
    if (leaving.current) return
    if (isOpen(window.history.state)) {
      leaving.current = true
      window.history.back()
    } else setOpen(false)
  }, [])

  return { open, show, back }
}
