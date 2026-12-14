import { addDays, parseKey, toKey } from '../lib/dates'

/** I sette giorni (da lunedì) della settimana che contiene la data */
export function weekDays(anchor: string): string[] {
  const monday = addDays(anchor, -((parseKey(anchor).getDay() + 6) % 7))
  return Array.from({ length: 7 }, (_, i) => addDays(monday, i))
}

export interface MonthCell {
  date: string
  inMonth: boolean
}

/** Griglia del mese a settimane intere, da lunedì */
export function monthGrid(anchor: string): MonthCell[][] {
  const month = anchor.slice(0, 7)
  const weeks: MonthCell[][] = []
  let week = weekDays(`${month}-01`)
  do {
    weeks.push(week.map((date) => ({ date, inMonth: date.startsWith(month) })))
    week = weekDays(addDays(week[0], 7))
  } while (week[0].startsWith(month))
  return weeks
}

/** Primo giorno del mese precedente o successivo (dal 31 gennaio non si salta febbraio) */
export function shiftMonth(anchor: string, delta: number): string {
  const d = parseKey(anchor)
  return toKey(new Date(d.getFullYear(), d.getMonth() + delta, 1))
}

const monthFmt = new Intl.DateTimeFormat('it-IT', { month: 'long', year: 'numeric' })
const shortFmt = new Intl.DateTimeFormat('it-IT', { day: 'numeric', month: 'short' })

const clockFmt = new Intl.DateTimeFormat('it-IT', { hour: '2-digit', minute: '2-digit' })
const fullShortFmt = new Intl.DateTimeFormat('it-IT', { day: 'numeric', month: 'short', year: 'numeric' })

/** "Segnato alle 08:05"; se segnato in un giorno diverso da quello a cui si riferisce, anche la data */
export function completedLabel(completedAt: number, date: string): string {
  const at = new Date(completedAt)
  const day = toKey(at)
  const when =
    day === date ? '' : ` il ${(day.slice(0, 4) === date.slice(0, 4) ? shortFmt : fullShortFmt).format(at)}`
  return `Segnato${when} alle ${clockFmt.format(at)}`
}

export function monthTitle(anchor: string): string {
  const s = monthFmt.format(parseKey(anchor))
  return s.charAt(0).toUpperCase() + s.slice(1)
}

export function weekTitle(anchor: string): string {
  const days = weekDays(anchor)
  return `${shortFmt.format(parseKey(days[0]))} – ${shortFmt.format(parseKey(days[6]))} ${days[6].slice(0, 4)}`
}
