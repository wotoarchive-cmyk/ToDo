/**
 * Persistenza degli integratori, in una chiave separata dalle attività:
 *  - v1 "todo:supplements:v1": { v: 1, supplements, records }
 *
 * Se il contenuto salvato non è leggibile per intero (danneggiato o scritto da una versione
 * più recente) si passa in sola lettura: non viene mai sovrascritto.
 */
import { isDateKey } from './dateKey'
import { emptySupplements, type IntakeRecord, type ScheduleVersion, type Supplement, type SupplementData } from './types'

export const SUPPLEMENTS_KEY = 'todo:supplements:v1'

export interface Loaded {
  data: SupplementData
  readOnly: boolean
}

const isObj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null
const isDateOrNull = (x: unknown) => x === null || isDateKey(x)

const isVersion = (v: unknown): v is ScheduleVersion =>
  isObj(v) &&
  isDateKey(v.effectiveFrom) &&
  typeof v.active === 'boolean' &&
  Array.isArray(v.weekdays) &&
  v.weekdays.every((d) => Number.isInteger(d) && d >= 0 && d <= 6) &&
  (v.time === null || typeof v.time === 'string') &&
  isDateOrNull(v.startDate) &&
  isDateOrNull(v.endDate)

const isSupplement = (s: unknown): s is Supplement =>
  isObj(s) &&
  typeof s.id === 'string' &&
  typeof s.name === 'string' &&
  typeof s.color === 'string' &&
  /^#[0-9a-f]{6}$/.test(s.color) &&
  typeof s.createdAt === 'number' &&
  typeof s.updatedAt === 'number' &&
  isDateOrNull(s.deletedOn) &&
  Array.isArray(s.schedules) &&
  s.schedules.length > 0 &&
  s.schedules.every(isVersion)

const isRecord = (r: unknown): r is IntakeRecord =>
  isObj(r) &&
  typeof r.supplementId === 'string' &&
  isDateKey(r.date) &&
  (r.status === 'taken' || r.status === 'not_taken') &&
  (r.completedAt === null || typeof r.completedAt === 'number') &&
  typeof r.updatedAt === 'number'

/** Tiene una sola voce per chiave: la più aggiornata */
function unique<T extends { updatedAt: number }>(items: T[], key: (x: T) => string): T[] {
  const map = new Map<string, T>()
  for (const x of items) {
    const prev = map.get(key(x))
    if (!prev || x.updatedAt >= prev.updatedAt) map.set(key(x), x)
  }
  return [...map.values()]
}

export function loadSupplements(): Loaded {
  const broken: Loaded = { data: emptySupplements(), readOnly: true }
  try {
    const raw = localStorage.getItem(SUPPLEMENTS_KEY)
    if (raw === null) return { data: emptySupplements(), readOnly: false }
    const doc: unknown = JSON.parse(raw)
    if (!isObj(doc) || doc.v !== 1 || !Array.isArray(doc.supplements) || !Array.isArray(doc.records)) return broken
    const supplements = unique(doc.supplements.filter(isSupplement), (s) => s.id)
    const records = unique(doc.records.filter(isRecord), (r) => `${r.supplementId}|${r.date}`)
    const readOnly = supplements.length !== doc.supplements.length || records.length !== doc.records.length
    return { data: { supplements, records }, readOnly }
  } catch {
    return broken
  }
}

/** false = non salvato (spazio esaurito o storage non disponibile) */
export function saveSupplements(data: SupplementData): boolean {
  try {
    localStorage.setItem(SUPPLEMENTS_KEY, JSON.stringify({ v: 1, ...data }))
    return true
  } catch {
    return false
  }
}
