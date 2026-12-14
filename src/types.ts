export type HabitKey = 'lettura' | 'disegno' | 'scrittura'

export interface Category {
  id: string
  name: string
  collapsed: boolean
  /** Categoria permanente di sistema: non si può eliminare né rinominare */
  key?: 'pratica'
}

export interface Task {
  id: string
  title: string
  /** Data locale nel formato YYYY-MM-DD */
  date: string
  completed: boolean
  createdAt: number
  /** null = attività senza categoria */
  categoryId: string | null
  /** Abitudine giornaliera ricorrente (Pratica): protetta da modifica ed eliminazione */
  habit: HabitKey | null
}

export interface Data {
  tasks: Task[]
  categories: Category[]
}
