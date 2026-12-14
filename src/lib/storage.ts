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

function read(key: string, version: number): Data | null {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return null
    const data: unknown = JSON.parse(raw)
    if (!isObj(data) || data.v !== version) return null
    return normalize(data.tasks, data.categories)
  } catch {
    return null
  }
}

export function loadData(): Data {
  const data = read(STORAGE_KEY, 3) ?? read(KEY_V2, 2) ?? read(KEY_V1, 1) ?? { tasks: [], categories: [] }
  return adoptHabits(data)
}

export function saveData(data: Data): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ v: 3, ...data }))
  } catch {
    /* spazio esaurito o storage non disponibile: l'app continua a funzionare in memoria */
  }
}
