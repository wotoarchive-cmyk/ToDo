import { describe, expect, it } from 'vitest'
import { dayTitle, formatLong, pastDayLabel } from './dates'

// British English throughout: day before month, Monday-first weeks, 24-hour clock.
// The comma after the weekday depends on the ICU version, so it is optional here.
describe('English date labels', () => {
  const today = '2026-11-19' // Thursday

  it('formats the full date in the header', () => {
    expect(formatLong(today)).toMatch(/^Thursday,? 19 November 2026$/)
  })

  it('names the days around today', () => {
    expect(dayTitle(today, today)).toBe('Today')
    expect(dayTitle('2026-11-18', today)).toBe('Yesterday')
    expect(dayTitle('2026-11-20', today)).toBe('Tomorrow')
    expect(dayTitle('2026-11-23', today)).toBe('Monday')
  })

  it('labels past days, adding the year only when it differs', () => {
    expect(pastDayLabel('2026-11-18', today)).toBe('Yesterday')
    expect(pastDayLabel('2026-11-15', today)).toMatch(/^Sunday,? 15 November$/)
    expect(pastDayLabel('2025-11-15', today)).toMatch(/^Saturday,? 15 November 2025$/)
  })
})
