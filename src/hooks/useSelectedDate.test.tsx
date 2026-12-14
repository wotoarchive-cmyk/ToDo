import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, renderHook } from '@testing-library/react'
import { useSelectedDate } from './useSelectedDate'
import { addDays, msUntilNextMidnight, todayKey, toKey } from '../lib/dates'

// Mese 10 = novembre (Date usa mesi da 0): l'orario è sempre quello LOCALE del dispositivo
const at = (h: number, m = 0, s = 0, day = 18) => new Date(2026, 10, day, h, m, s)

beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

describe('data locale', () => {
  it('usa la data locale, mai quella UTC', () => {
    // 23:30 locale: in fusi a ovest di UTC la data UTC sarebbe già il giorno dopo,
    // e alle 00:30 locale in fusi a est di UTC sarebbe ancora il giorno prima.
    expect(toKey(at(23, 30))).toBe('2026-11-18')
    expect(toKey(at(0, 30))).toBe('2026-11-18')
    vi.setSystemTime(at(23, 59, 59))
    expect(todayKey()).toBe('2026-11-18')
    vi.setSystemTime(at(0, 0, 1, 19))
    expect(todayKey()).toBe('2026-11-19')
  })

  it('addDays attraversa fine mese e anno senza errori', () => {
    expect(addDays('2026-11-30', 1)).toBe('2026-12-01')
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28')
  })

  it('calcola i millisecondi alla prossima mezzanotte locale', () => {
    expect(msUntilNextMidnight(at(23, 59, 50))).toBe(10_000)
    expect(msUntilNextMidnight(at(0, 0, 0))).toBe(24 * 3600 * 1000)
  })
})

describe('cambio di giornata a mezzanotte', () => {
  it('con l\'app aperta, a mezzanotte passa da solo al nuovo giorno', () => {
    vi.setSystemTime(at(23, 59, 50))
    const { result } = renderHook(() => useSelectedDate())
    expect(result.current.today).toBe('2026-11-18')
    expect(result.current.selected).toBe('2026-11-18')

    act(() => {
      vi.advanceTimersByTime(9_000) // ancora prima di mezzanotte
    })
    expect(result.current.selected).toBe('2026-11-18')

    act(() => {
      vi.advanceTimersByTime(2_000) // oltre la mezzanotte
    })
    expect(result.current.today).toBe('2026-11-19')
    expect(result.current.selected).toBe('2026-11-19')
  })

  it('se si stava guardando un altro giorno, non viene spostato', () => {
    vi.setSystemTime(at(23, 59, 50))
    const { result } = renderHook(() => useSelectedDate())
    act(() => result.current.shift(-3)) // 15 novembre
    act(() => {
      vi.advanceTimersByTime(15_000)
    })
    expect(result.current.today).toBe('2026-11-19')
    expect(result.current.selected).toBe('2026-11-15')
    act(() => result.current.goToday())
    expect(result.current.selected).toBe('2026-11-19')
  })

  it('riaprendo l\'app dopo mezzanotte (ritorno in primo piano) mostra subito il nuovo giorno', () => {
    vi.setSystemTime(at(22, 0))
    const { result } = renderHook(() => useSelectedDate())
    expect(result.current.selected).toBe('2026-11-18')

    // il telefono resta in standby: i timer non girano, l'orologio avanza fino all'indomani
    vi.setSystemTime(at(7, 30, 0, 19))
    act(() => {
      document.dispatchEvent(new Event('visibilitychange'))
    })
    expect(result.current.today).toBe('2026-11-19')
    expect(result.current.selected).toBe('2026-11-19')
  })

  it('un cambio di fuso/orologio viene recepito entro un minuto anche senza eventi', () => {
    vi.setSystemTime(at(12, 0))
    const { result } = renderHook(() => useSelectedDate())
    vi.setSystemTime(at(12, 0, 0, 20)) // salto di orologio di due giorni
    act(() => {
      vi.advanceTimersByTime(60_000)
    })
    expect(result.current.today).toBe('2026-11-20')
  })
})
