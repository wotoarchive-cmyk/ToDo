import type { Category, Data, HabitKey, Task } from '../types'
import { parseKey } from './dates'

export const PRACTICE_NAME = 'Practice'
/** Nomi salvati dalla versione italiana dell'app: riconosciuti e tradotti in lettura */
const LEGACY_NAME = 'Pratica'
export const PRATICA_DEFAULT_ID = 'cat-pratica'

/** Le abitudini giornaliere, nell'ordine in cui vengono generate */
// le chiavi interne restano quelle di sempre: sono nei dati salvati
export const HABITS: ReadonlyArray<{ key: HabitKey; title: string; legacyTitle: string }> = [
  { key: 'lettura', title: 'Reading', legacyTitle: 'Lettura' },
  { key: 'disegno', title: 'Drawing', legacyTitle: 'Disegno' },
  { key: 'scrittura', title: 'Writing', legacyTitle: 'Scrittura' },
]

export const isHabitKey = (k: unknown): k is HabitKey => HABITS.some((h) => h.key === k)

const habitTitle = (key: HabitKey) => HABITS.find((h) => h.key === key)!.title

/** Id deterministico: la stessa abitudine nello stesso giorno ha sempre lo stesso id */
export const habitId = (date: string, key: HabitKey) => `habit-${date}-${key}`

/**
 * Garantisce che esista la categoria permanente "Practice".
 * Se esiste già una categoria con quel nome (creata a mano nella versione precedente)
 * viene ADOTTATA: stesso id, quindi le attività già assegnate restano al loro posto.
 */
function withPratica(categories: Category[]): { categories: Category[]; pratica: Category } {
  const byKey = categories.find((c) => c.key === 'pratica')
  const named = (name: string) => categories.find((c) => c.name.trim().toLowerCase() === name.toLowerCase())
  const adopted = byKey ?? named(LEGACY_NAME) ?? named(PRACTICE_NAME)
  if (adopted) {
    if (adopted.key === 'pratica' && adopted.name === PRACTICE_NAME) return { categories, pratica: adopted }
    const pratica: Category = { ...adopted, name: PRACTICE_NAME, key: 'pratica' }
    return { categories: categories.map((c) => (c === adopted ? pratica : c)), pratica }
  }
  const pratica: Category = { id: PRATICA_DEFAULT_ID, name: PRACTICE_NAME, collapsed: false, key: 'pratica' }
  return { categories: [...categories, pratica], pratica }
}

/**
 * Migrazione: riconosce come abitudini le attività già presenti in "Practice" che si chiamano
 * Reading / Drawing / Writing (o con i vecchi nomi italiani). Conserva stato di completamento, data
 * e posizione; normalizza solo il titolo (es. "scrittura" → "Writing"), anche nelle abitudini
 * già salvate dalla versione italiana.
 * Se nello stesso giorno ci sono due attività con lo stesso nome, ne viene adottata una sola
 * e l'altra resta una normale attività: non viene mai cancellato nulla.
 * Idempotente.
 */
export function adoptHabits(data: Data): Data {
  const { categories, pratica } = withPratica(data.categories)
  const taken = new Set(data.tasks.filter((t) => t.habit).map((t) => `${t.date}|${t.habit}`))
  let changed = categories !== data.categories
  const tasks = data.tasks.map((t) => {
    if (t.habit) {
      if (t.title === habitTitle(t.habit)) return t
      changed = true
      return { ...t, title: habitTitle(t.habit) }
    }
    if (t.categoryId !== pratica.id) return t
    const title = t.title.trim().toLowerCase()
    const habit = HABITS.find((h) => [h.title, h.legacyTitle].some((n) => n.toLowerCase() === title))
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
