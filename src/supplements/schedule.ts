/**
 * Regole degli integratori, come funzioni pure.
 * Ogni funzione che modifica restituisce LO STESSO oggetto se non c'è nulla da cambiare.
 * `today` è sempre la data locale corrente (YYYY-MM-DD).
 */
import { parseKey } from '../lib/dates'
import { isDateKey } from './dateKey'
import type { IntakeRecord, ScheduleRule, ScheduleVersion, Supplement, SupplementData, SupplementInput } from './types'

export const currentRule = (s: Supplement): ScheduleVersion => s.schedules[s.schedules.length - 1]

/** La versione in vigore in una data: per le date precedenti alla prima versione vale la regola iniziale */
export function ruleFor(s: Supplement, date: string): ScheduleVersion | null {
  for (let i = s.schedules.length - 1; i >= 0; i--) {
    if (s.schedules[i].effectiveFrom <= date) return s.schedules[i]
  }
  return s.schedules[0] ?? null
}

export function isScheduled(s: Supplement, date: string): boolean {
  if (s.deletedOn && date >= s.deletedOn) return false
  const r = ruleFor(s, date)
  if (!r || !r.active) return false
  if (r.startDate && date < r.startDate) return false
  if (r.endDate && date > r.endDate) return false
  return r.weekdays.includes(parseKey(date).getDay())
}

export type EntryStatus = 'taken' | 'pending' | 'upcoming'

export interface DayEntry {
  supplement: Supplement
  date: string
  time: string | null
  status: EntryStatus
  /** Quando è stata segnata come presa; null se non presa */
  completedAt: number | null
  /** false = risulta preso, ma il giorno è uscito dal programma (modifica fatta lo stesso giorno) */
  scheduled: boolean
}

const recordKey = (supplementId: string, date: string) => `${supplementId}|${date}`

const indexRecords = (records: IntakeRecord[]) => new Map(records.map((r) => [recordKey(r.supplementId, r.date), r]))

function entryFor(s: Supplement, date: string, today: string, record: IntakeRecord | undefined): DayEntry | null {
  const scheduled = isScheduled(s, date)
  // fuori programma si mostra solo ciò che risulta effettivamente preso
  if (!scheduled && record?.status !== 'taken') return null
  const status: EntryStatus = record?.status === 'taken' ? 'taken' : date > today ? 'upcoming' : 'pending'
  const completedAt = record?.status === 'taken' ? record.completedAt : null
  return { supplement: s, date, time: ruleFor(s, date)?.time ?? null, status, completedAt, scheduled }
}

// Per orario (senza orario in fondo), poi per anzianità: ordine stabile in tutto il calendario
const byTime = (a: DayEntry, b: DayEntry) =>
  (a.time ?? '99:99').localeCompare(b.time ?? '99:99') ||
  a.supplement.createdAt - b.supplement.createdAt ||
  a.supplement.name.localeCompare(b.supplement.name)

/** Le occorrenze di più giorni, indicizzando le registrazioni una volta sola */
export function entriesByDate(data: SupplementData, dates: string[], today: string): Map<string, DayEntry[]> {
  const records = indexRecords(data.records)
  return new Map(
    dates.map((date) => [
      date,
      data.supplements
        .map((s) => entryFor(s, date, today, records.get(recordKey(s.id, date))))
        .filter((e): e is DayEntry => e !== null)
        .sort(byTime),
    ]),
  )
}

export const dayEntries = (data: SupplementData, date: string, today: string): DayEntry[] =>
  entriesByDate(data, [date], today).get(date)!

export interface Adherence {
  supplement: Supplement
  taken: number
  scheduled: number
  /** Occorrenze previste nei giorni futuri del periodo */
  upcoming: number
}

/** Per ogni integratore presente nel periodo: occorrenze previste fino a oggi e quante prese */
export function adherence(data: SupplementData, dates: string[], today: string): Adherence[] {
  const totals = new Map<string, Adherence>()
  for (const entries of entriesByDate(data, dates, today).values()) {
    for (const e of entries) {
      const row = totals.get(e.supplement.id) ?? { supplement: e.supplement, taken: 0, scheduled: 0, upcoming: 0 }
      if (e.scheduled && e.date > today) row.upcoming++
      else if (e.scheduled) {
        row.scheduled++
        if (e.status === 'taken') row.taken++
      }
      totals.set(e.supplement.id, row)
    }
  }
  return data.supplements.flatMap((s) => totals.get(s.id) ?? [])
}

// ---------- Modifiche ----------

export type InputError = 'name' | 'color' | 'weekdays' | 'date' | 'range'

export function validateInput(data: SupplementData, input: SupplementInput, id?: string): InputError | null {
  if (!input.name.trim()) return 'name'
  const color = input.color.toLowerCase()
  if (!/^#[0-9a-f]{6}$/.test(color) || data.supplements.some((s) => s.id !== id && s.color === color)) return 'color'
  if (input.weekdays.length === 0) return 'weekdays'
  // stesso formato richiesto in lettura: un anno a 5 cifre renderebbe i dati illeggibili
  if ([input.startDate, input.endDate].some((d) => d && !isDateKey(d))) return 'date'
  if (input.startDate && input.endDate && input.endDate < input.startDate) return 'range'
  return null
}

const toRule = (i: ScheduleRule): ScheduleRule => ({
  active: i.active,
  weekdays: [...new Set(i.weekdays)].sort(),
  time: i.time || null,
  startDate: i.startDate || null,
  endDate: i.endDate || null,
})

const sameRule = (a: ScheduleRule, b: ScheduleRule) => JSON.stringify(toRule(a)) === JSON.stringify(toRule(b))

/** La nuova regola vale da oggi: le versioni precedenti a oggi non vengono mai toccate */
const versionsFrom = (s: Supplement, rule: ScheduleRule, today: string): ScheduleVersion[] => [
  ...s.schedules.filter((v) => v.effectiveFrom < today),
  { ...rule, effectiveFrom: today },
]

const replace = (data: SupplementData, next: Supplement): SupplementData => ({
  ...data,
  supplements: data.supplements.map((s) => (s.id === next.id ? next : s)),
})

export function createSupplement(
  data: SupplementData,
  id: string,
  input: SupplementInput,
  today: string,
  now: number,
): SupplementData {
  if (validateInput(data, input, id) || data.supplements.some((s) => s.id === id)) return data
  const rule = toRule(input)
  const supplement: Supplement = {
    id,
    name: input.name.trim(),
    color: input.color.toLowerCase(),
    createdAt: now,
    updatedAt: now,
    deletedOn: null,
    schedules: [{ ...rule, effectiveFrom: today }],
  }
  return { ...data, supplements: [...data.supplements, supplement] }
}

export function updateSupplement(
  data: SupplementData,
  id: string,
  input: SupplementInput,
  today: string,
  now: number,
): SupplementData {
  const s = data.supplements.find((x) => x.id === id)
  if (!s || s.deletedOn || validateInput(data, input, id)) return data
  const name = input.name.trim()
  const color = input.color.toLowerCase()
  const rule = toRule(input)
  const ruleChanged = !sameRule(rule, currentRule(s))
  if (!ruleChanged && name === s.name && color === s.color) return data
  return replace(data, {
    ...s,
    name,
    color,
    updatedAt: now,
    schedules: ruleChanged ? versionsFrom(s, rule, today) : s.schedules,
  })
}

export function setActive(data: SupplementData, id: string, active: boolean, today: string, now: number): SupplementData {
  const s = data.supplements.find((x) => x.id === id)
  if (!s) return data
  return updateSupplement(data, id, { ...currentRule(s), name: s.name, color: s.color, active }, today, now)
}

export function deleteSupplement(data: SupplementData, id: string, today: string, now: number): SupplementData {
  const s = data.supplements.find((x) => x.id === id)
  if (!s || s.deletedOn) return data
  return replace(data, { ...s, deletedOn: today, updatedAt: now })
}

export function restoreSupplement(data: SupplementData, id: string, now: number): SupplementData {
  const s = data.supplements.find((x) => x.id === id)
  if (!s?.deletedOn) return data
  return replace(data, { ...s, deletedOn: null, updatedAt: now })
}

/** Segna presa / non presa una sola data (oggi o passata). Una sola registrazione per integratore e giorno. */
export function setTaken(
  data: SupplementData,
  id: string,
  date: string,
  taken: boolean,
  today: string,
  now: number,
): SupplementData {
  const s = data.supplements.find((x) => x.id === id)
  if (!s || date > today) return data
  const existing = data.records.find((r) => r.supplementId === id && r.date === date)
  if (!existing && (!taken || !isScheduled(s, date))) return data
  const status = taken ? 'taken' : 'not_taken'
  if (existing?.status === status) return data
  const record: IntakeRecord = { supplementId: id, date, status, completedAt: taken ? now : null, updatedAt: now }
  return {
    ...data,
    records: existing ? data.records.map((r) => (r === existing ? record : r)) : [...data.records, record],
  }
}
