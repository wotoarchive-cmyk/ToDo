import type { Task } from '../types'

export interface RecoverDay {
  /** Data originale delle attività (YYYY-MM-DD locale) */
  date: string
  tasks: Task[]
}

/**
 * "Da recuperare": attività dei giorni precedenti a `today` non ancora completate.
 * È una vista calcolata al volo sugli stessi oggetti salvati (nessuna copia, nessun dato
 * persistito in più): completare/riaprire un'attività, ovunque avvenga, aggiorna la lista.
 * Le abitudini di "Pratica" sono escluse: si rigenerano ogni giorno e non vanno recuperate.
 * Gruppi dal giorno più recente al più vecchio; dentro il giorno l'ordine originale.
 */
export function buildRecover(tasks: Task[], today: string): RecoverDay[] {
  const byDate = new Map<string, Task[]>()
  for (const t of tasks) {
    if (t.completed || t.habit || t.date >= today) continue
    const list = byDate.get(t.date)
    if (list) list.push(t)
    else byDate.set(t.date, [t])
  }
  return [...byDate.keys()]
    .sort()
    .reverse()
    .map((date) => ({ date, tasks: byDate.get(date)! }))
}
