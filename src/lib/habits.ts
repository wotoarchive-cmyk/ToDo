import type { Category, Data, HabitKey, Task } from '../types'
import { parseKey } from './dates'

export const PRATICA_NAME = 'Pratica'
export const PRATICA_DEFAULT_ID = 'cat-pratica'

/** Le abitudini giornaliere, nell'ordine in cui vengono generate */
export const HABITS: ReadonlyArray<{ key: HabitKey; title: string }> = [
  { key: 'lettura', title: 'Lettura' },
  { key: 'disegno', title: 'Disegno' },
  { key: 'scrittura', title: 'Scrittura' },
]

export const isHabitKey = (k: unknown): k is HabitKey => HABITS.some((h) => h.key === k)

const habitTitle = (key: HabitKey) => HABITS.find((h) => h.key === key)!.title

/** Id deterministico: la stessa abitudine nello stesso giorno ha sempre lo stesso id */
export const habitId = (date: string, key: HabitKey) => `habit-${date}-${key}`

/**
 * Garantisce che esista la categoria permanente "Pratica".
 * Se esiste già una categoria con quel nome (creata a mano nella versione precedente)
 * viene ADOTTATA: stesso id, quindi le attività già assegnate restano al loro posto.
 */
function withPratica(categories: Category[]): { categories: Category[]; pratica: Category } {
  const byKey = categories.find((c) => c.key === 'pratica')
  const adopted = byKey ?? categories.find((c) => c.name.trim().toLowerCase() === PRATICA_NAME.toLowerCase())
  if (adopted) {
    if (adopted.key === 'pratica' && adopted.name === PRATICA_NAME) return { categories, pratica: adopted }
    const pratica: Category = { ...adopted, name: PRATICA_NAME, key: 'pratica' }
    return { categories: categories.map((c) => (c === adopted ? pratica : c)), pratica }
  }
  const pratica: Category = { id: PRATICA_DEFAULT_ID, name: PRATICA_NAME, collapsed: false, key: 'pratica' }
  return { categories: [...categories, pratica], pratica }
}

/**
 * Migrazione: riconosce come abitudini le attività già presenti in "Pratica" che si chiamano
 * Lettura / Disegno / Scrittura. Conserva stato di completamento, data e posizione;
 * normalizza solo il titolo (es. "scrittura" → "Scrittura").
 * Se nello stesso giorno ci sono due attività con lo stesso nome, ne viene adottata una sola
 * e l'altra resta una normale attività: non viene mai cancellato nulla.
 * Idempotente.
 */
export function adoptHabits(data: Data): Data {
  const { categories, pratica } = withPratica(data.categories)
  const taken = new Set(data.tasks.filter((t) => t.habit).map((t) => `${t.date}|${t.habit}`))
  let changed = categories !== data.categories
  const tasks = data.tasks.map((t) => {
    if (t.habit || t.categoryId !== pratica.id) return t
    const habit = HABITS.find((h) => h.title.toLowerCase() === t.title.trim().toLowerCase())
    if (!habit || taken.has(`${t.date}|${habit.key}`)) return t
    taken.add(`${t.date}|${habit.key}`)
    changed = true
    return { ...t, habit: habit.key, title: habit.title }
  })
  return changed ? { categories, tasks } : data
}

/**
 * Genera le tre abitudini per la data indicata, solo se mancano.
 * Non crea mai duplicati e non modifica le attività già presenti.
 * Restituisce lo stesso oggetto se non c'è nulla da aggiungere.
 */
export function ensureHabits(data: Data, date: string): Data {
  const { categories, pratica } = withPratica(data.categories)
  const existing = new Set(data.tasks.filter((t) => t.habit && t.date === date).map((t) => t.habit))
  const missing = HABITS.filter((h) => !existing.has(h.key))
  if (missing.length === 0 && categories === data.categories) return data

  const createdAt = parseKey(date).getTime()
  const created: Task[] = missing.map((h) => ({
    id: habitId(date, h.key),
    title: habitTitle(h.key),
    date,
    completed: false,
    createdAt,
    categoryId: pratica.id,
    habit: h.key,
  }))
  return { categories, tasks: [...data.tasks, ...created] }
}
