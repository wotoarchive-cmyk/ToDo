import { useCallback, useEffect, useRef, useState } from 'react'
import { addDays, msUntilNextMidnight, todayKey } from '../lib/dates'

// Controllo di sicurezza periodico (cambio fuso orario, orologio modificato, timer sospesi)
const MAX_CHECK_MS = 60_000

export function useSelectedDate() {
  const [today, setToday] = useState(todayKey)
  const [selected, setSelected] = useState(todayKey)
  const todayRef = useRef(today)

  useEffect(() => {
    let timer: number | undefined

    const refresh = () => {
      window.clearTimeout(timer)
      const now = todayKey()
      const prev = todayRef.current
      if (now !== prev) {
        todayRef.current = now
        setToday(now)
        // Segue il cambio di giornata solo se si stava guardando "oggi"
        setSelected((s) => (s === prev ? now : s))
      }
      // Si risveglia esattamente a mezzanotte locale (o al massimo tra un minuto)
      timer = window.setTimeout(refresh, Math.min(msUntilNextMidnight() + 250, MAX_CHECK_MS))
    }

    const onVisible = () => document.visibilityState === 'visible' && refresh()

    refresh()
    document.addEventListener('visibilitychange', onVisible)
    window.addEventListener('focus', refresh)
    window.addEventListener('pageshow', refresh)
    return () => {
      window.clearTimeout(timer)
      document.removeEventListener('visibilitychange', onVisible)
      window.removeEventListener('focus', refresh)
      window.removeEventListener('pageshow', refresh)
    }
  }, [])

  const shift = useCallback((delta: number) => setSelected((s) => addDays(s, delta)), [])
  const goToday = useCallback(() => setSelected(todayRef.current), [])

  return { today, selected, setSelected, shift, goToday }
}
