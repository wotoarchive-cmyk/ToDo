import type { Category, Data, Task } from '../types'

export const mk = (over: Partial<Task> & Pick<Task, 'id' | 'title' | 'date'>): Task => ({
  completed: false,
  createdAt: 1,
  categoryId: null,
  habit: null,
  ...over,
})

export const cat = (id: string, name: string, over: Partial<Category> = {}): Category => ({
  id,
  name,
  collapsed: false,
  ...over,
})

/**
 * Dati nel formato v2 (precedente alle abitudini), con la stessa forma di quelli reali sul telefono:
 * categoria "Pratica" già creata a mano (compressa), con Disegno e Lettura completate e
 * "scrittura" in minuscolo non completata, più attività senza categoria.
 * In più un giorno precedente, per verificare che lo storico non venga toccato.
 */
export const V2_RAW = {
  v: 2,
  categories: [{ id: 'p-old', name: 'Pratica', collapsed: true }],
  tasks: [
    { id: 'u1', title: 'Lavatrice', date: '2026-11-18', completed: false, createdAt: 10, categoryId: null },
    { id: 'u2', title: 'Aspirapolvere', date: '2026-11-18', completed: false, createdAt: 11, categoryId: null },
    { id: 'h1', title: 'Disegno', date: '2026-11-18', completed: true, createdAt: 12, categoryId: 'p-old' },
    { id: 'h2', title: 'Lettura', date: '2026-11-18', completed: true, createdAt: 13, categoryId: 'p-old' },
    { id: 'h3', title: 'scrittura', date: '2026-11-18', completed: false, createdAt: 14, categoryId: 'p-old' },
    { id: 'old1', title: 'Lettura', date: '2026-11-17', completed: true, createdAt: 5, categoryId: 'p-old' },
    { id: 'old2', title: 'Disegno', date: '2026-11-17', completed: false, createdAt: 6, categoryId: 'p-old' },
  ],
}

export const emptyData = (): Data => ({ tasks: [], categories: [] })
