import type { Category, Task } from '../types'

export interface Group {
  category: Category
  /** Tutte le attività della categoria nel giorno, anche quelle già completate */
  tasks: Task[]
  done: number
  total: number
}

export interface SectionView {
  /** Attività senza categoria */
  loose: Task[]
  groups: Group[]
}

export interface DayView {
  todo: SectionView
  done: SectionView
  /** Attività ancora da completare (di tutto il giorno) */
  pendingCount: number
  /** Attività mostrate nella sezione "Completate" */
  doneSectionCount: number
}

/**
 * Regole di visualizzazione:
 *  - attività senza categoria: "Da fare" se non completata, "Completate" se completata;
 *  - categoria con almeno un'attività non completata: SOLO in "Da fare", con tutte le sue attività;
 *  - categoria con tutte le attività completate: SOLO in "Completate".
 * Una categoria non compare mai in entrambe le sezioni.
 */
export function buildView(dayTasks: Task[], categories: Category[]): DayView {
  const known = new Set(categories.map((c) => c.id))
  const todo: SectionView = { loose: [], groups: [] }
  const done: SectionView = { loose: [], groups: [] }

  for (const t of dayTasks) {
    if (!t.categoryId || !known.has(t.categoryId)) (t.completed ? done : todo).loose.push(t)
  }

  for (const category of categories) {
    const tasks = dayTasks.filter((t) => t.categoryId === category.id)
    if (tasks.length === 0) continue
    const completed = tasks.filter((t) => t.completed).length
    const group: Group = { category, tasks, done: completed, total: tasks.length }
    ;(completed === tasks.length ? done : todo).groups.push(group)
  }

  return {
    todo,
    done,
    pendingCount: dayTasks.filter((t) => !t.completed).length,
    doneSectionCount: done.loose.length + done.groups.reduce((n, g) => n + g.tasks.length, 0),
  }
}
