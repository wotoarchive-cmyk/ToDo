import { describe, expect, it } from 'vitest'
import { completedLabel, monthGrid, monthTitle, shiftMonth, weekDays, weekTitle } from './calendar'

describe('calendario', () => {
  it('la settimana parte di lunedì, anche partendo da domenica o a cavallo d’anno', () => {
    expect(weekDays('2026-12-04')).toEqual([
      '2026-11-30', '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05', '2026-12-06',
    ])
    expect(weekDays('2026-12-06')[0]).toBe('2026-11-30')
    expect(weekDays('2027-01-01')).toContain('2026-12-31')
  })

  it('il mese è una griglia di settimane intere con i giorni esterni marcati', () => {
    const g = monthGrid('2026-12-15')
    expect(g).toHaveLength(5)
    expect(g.every((w) => w.length === 7)).toBe(true)
    expect(g[0][0]).toEqual({ date: '2026-11-30', inMonth: false })
    expect(g[0][1]).toEqual({ date: '2026-12-01', inMonth: true })
    expect(g[4][6]).toEqual({ date: '2027-01-03', inMonth: false })
    expect(g.flat().filter((c) => c.inMonth)).toHaveLength(31)
  })

  it('gestisce mesi da 4 e 6 settimane e il bisestile', () => {
    expect(monthGrid('2027-02-10')).toHaveLength(4)
    expect(monthGrid('2026-08-10')).toHaveLength(6)
    expect(monthGrid('2028-02-10').flat().filter((c) => c.inMonth)).toHaveLength(29)
  })

  it('ogni data compare una volta sola anche nei mesi del cambio d’ora', () => {
    for (const anchor of ['2026-03-15', '2026-10-15']) {
      const dates = monthGrid(anchor).flat().map((c) => c.date)
      expect(new Set(dates).size).toBe(dates.length)
    }
  })

  it('scorre i mesi senza saltarne', () => {
    expect(shiftMonth('2026-01-31', 1)).toBe('2026-02-01')
    expect(shiftMonth('2026-12-04', 1)).toBe('2027-01-01')
    expect(shiftMonth('2027-01-31', -1)).toBe('2026-12-01')
  })

  it('descrive quando è stata segnata l’assunzione', () => {
    const at = new Date(2027, 0, 2, 8, 5).getTime()
    expect(completedLabel(at, '2027-01-02')).toBe('Segnato alle 08:05')
    expect(completedLabel(at, '2027-01-01')).toBe('Segnato il 2 gen alle 08:05')
    expect(completedLabel(at, '2026-12-31')).toBe('Segnato il 2 gen 2027 alle 08:05')
  })

  it('titoli in italiano', () => {
    expect(monthTitle('2026-12-04')).toBe('Dicembre 2026')
    expect(weekTitle('2026-12-04')).toMatch(/30 nov.*6 dic.*2026/)
  })
})
