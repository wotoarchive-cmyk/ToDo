import type { Category, Data, Task } from '../types'
import { adoptHabits, isHabitKey } from './habits'

/**
 * Versioni dello schema (ogni versione ha la propria chiave):
 *  - v1 "todo:v1": { v: 1, tasks }
 *  - v2 "todo:v2": { v: 2, tasks, categories }
 *  - v3 "todo:v3": { v: 3, tasks, categories }  – abitudini giornaliere (Pratica)
 *
 * La migrazione avviene in lettura e NON modifica né cancella mai le chiavi precedenti:
 * restano intatte come copia di sicurezza (la versione più vecchia dell'app le leggerebbe ancora).
 */
const KEY_V1 = 'todo:v1'
const KEY_V2 = 'todo:v2'
export const STORAGE_KEY = 'todo:v3'

const isObj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null

const isCategory = (c: unknown): c is Category =>
  isObj(c) && typeof c.id === 'string' && typeof c.name === 'string'

const isTask = (t: unknown): t is Task =>
  isObj(t) &&
  typeof t.id === 'string' &&
  typeof t.title === 'string' &&
  typeof t.date === 'string' &&
  typeof t.completed === 'boolean' &&
  typeof t.createdAt === 'number'

export function normalize(rawTasks: unknown, rawCategories: unknown): Data {
  const categories = (Array.isArray(rawCategories) ? rawCategories : []).filter(isCategory).map((c) => {
    const cat: Category = { id: c.id, name: c.name, collapsed: c.collapsed === true }
    if (c.key === 'pratica') cat.key = 'pratica'
    return cat
  })
  const ids = new Set(categories.map((c) => c.id))
  const tasks = (Array.isArray(rawTasks) ? rawTasks : []).filter(isTask).map((t) => ({
    ...t,
    categoryId: typeof t.categoryId === 'string' && ids.has(t.categoryId) ? t.categoryId : null,
    habit: isHabitKey(t.habit) ? t.habit : null,
  }))
  return { tasks, categories }
}

/**
 * Perché i dati salvati non si possono riscrivere senza perdere qualcosa:
 *  - corrupt: non è JSON
 *  - unsupported: versione, campi o valori che questa versione dell'app non conosce
 *  - partial: alcune voci sono rovinate e verrebbero scartate
 *  - unavailable: lo storage non si lascia leggere
 */
export type StorageProblem = 'corrupt' | 'unsupported' | 'partial' | 'unavailable'

export interface LoadedTasks {
  data: Data
  /** null = si può salvare. Altrimenti sola lettura: in `data` c'è solo ciò che si riesce a mostrare */
  problem: StorageProblem | null
}

const nothing = (): Data => ({ tasks: [], categories: [] })

const onlyHas = (o: Record<string, unknown>, keys: string[]) => Object.keys(o).every((k) => keys.includes(k))

/** Valori che normalize() cancellerebbe perché sono di un formato che non conosce (solo v3) */
function isUnsupported(doc: Record<string, unknown>, tasks: unknown[], categories: unknown[]): boolean {
  return (
    !onlyHas(doc, ['v', 'tasks', 'categories']) ||
    categories.some(
      (c) => isObj(c) && (!onlyHas(c, ['id', 'name', 'collapsed', 'key']) || (c.key !== undefined && c.key !== 'pratica')),
    ) ||
    tasks.some((t) => isObj(t) && t.habit != null && !isHabitKey(t.habit))
  )
}

/** Voci che normalize() scarterebbe o cambierebbe */
function isPartial(doc: Record<string, unknown>, version: number): boolean {
  const { tasks } = doc
  const categories = version === 1 ? [] : doc.categories
  if (!Array.isArray(tasks) || !Array.isArray(categories)) return true
  if (!categories.every((c) => isCategory(c) && ['boolean', 'undefined'].includes(typeof c.collapsed))) return true
  const ids = new Set<unknown>(categories.filter(isCategory).map((c) => c.id))
  return !tasks.every((t) => isTask(t) && (t.categoryId == null || ids.has(t.categoryId)))
}

function inspect(raw: string, version: number): LoadedTasks {
  let doc: unknown
  try {
    doc = JSON.parse(raw)
  } catch {
    return { data: nothing(), problem: 'corrupt' }
  }
  // di un'altra versione non si interpreta nulla
  if (!isObj(doc) || doc.v !== version) return { data: nothing(), problem: 'unsupported' }
  const list = (x: unknown) => (Array.isArray(x) ? x : [])
  const problem =
    version === 3 && isUnsupported(doc, list(doc.tasks), list(doc.categories))
      ? 'unsupported'
      : isPartial(doc, version)
        ? 'partial'
        : null
  return { data: normalize(doc.tasks, doc.categories), problem }
}

/** La fonte è la chiave più recente che esiste: se non si legge bene, non si ripiega su una più vecchia */
function readStored(): LoadedTasks {
  try {
    for (const [key, version] of [[STORAGE_KEY, 3], [KEY_V2, 2], [KEY_V1, 1]] as const) {
      const raw = localStorage.getItem(key)
      if (raw !== null) return inspect(raw, version)
    }
    return { data: nothing(), problem: null }
  } catch {
    return { data: nothing(), problem: 'unavailable' }
  }
}

export function loadTasks(): LoadedTasks {
  const { data, problem } = readStored()
  // a dati illeggibili non si aggiunge nulla, nemmeno la categoria permanente
  const empty = data.tasks.length === 0 && data.categories.length === 0
  return { data: problem && empty ? data : adoptHabits(data), problem }
}

export const loadData = (): Data => loadTasks().data

/** false = scrittura rifiutata, per non distruggere ciò che è salvato ora */
export function saveData(data: Data): boolean {
  // ricontrollato a ogni scrittura: un'altra finestra può aver salvato dati più recenti
  if (readStored().problem) return false
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ v: 3, ...data }))
  } catch {
    /* spazio esaurito o storage non disponibile: l'app continua a funzionare in memoria */
  }
  return true
}
