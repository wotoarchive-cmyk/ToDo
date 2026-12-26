import { useCallback, useEffect, useState } from 'react'
import type { Category, Data, Task } from '../types'
import { loadTasks, saveData, STORAGE_KEY } from '../lib/storage'
import { ensureHabits } from '../lib/habits'

const newId = () =>
  typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`

export interface DeletedTask {
  task: Task
  index: number
}

export interface DeletedCategory {
  category: Category
  index: number
  /** Attività che erano assegnate alla categoria, per poterle riassegnare con "Annulla" */
  taskIds: string[]
}

export function useTasks() {
  const [stored, setStored] = useState(loadTasks)
  const { data, problem } = stored
  const { tasks, categories } = data

  useEffect(() => {
    // sola lettura: non si scrive. Una scrittura rifiutata porta in sola lettura
    if (!problem && !saveData(data)) setStored(loadTasks())
  }, [data, problem])

  /** Ogni modifica ai dati passa di qui: in sola lettura non succede nulla */
  const setData = useCallback((fn: (prev: Data) => Data) => {
    setStored((s) => {
      if (s.problem) return s
      const next = fn(s.data)
      return next === s.data ? s : { ...s, data: next }
    })
  }, [])

  // Mantiene sincronizzate più schede/finestre aperte sugli stessi dati
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY) setStored(loadTasks())
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  const setTasks = useCallback((fn: (prev: Task[]) => Task[]) => {
    setData((d) => ({ ...d, tasks: fn(d.tasks) }))
  }, [setData])

  /** Genera le abitudini di Pratica per il giorno indicato, se mancano (idempotente) */
  const ensureDay = useCallback((date: string) => {
    setData((d) => ensureHabits(d, date))
  }, [setData])

  const add = useCallback(
    (title: string, date: string, categoryId: string | null) => {
      setTasks((prev) => [
        ...prev,
        { id: newId(), title, date, completed: false, createdAt: Date.now(), categoryId, habit: null },
      ])
    },
    [setTasks],
  )

  // Le abitudini non si possono modificare: se ne cambia solo lo stato di completamento
  const edit = useCallback(
    (id: string, title: string, categoryId: string | null) => {
      setTasks((prev) => prev.map((t) => (t.id === id && !t.habit ? { ...t, title, categoryId } : t)))
    },
    [setTasks],
  )

  const toggle = useCallback(
    (id: string) => {
      setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t)))
    },
    [setTasks],
  )

  const remove = useCallback(
    (id: string): DeletedTask | null => {
      const index = tasks.findIndex((t) => t.id === id)
      if (problem || index < 0 || tasks[index].habit) return null // le abitudini non si eliminano
      const deleted = { task: tasks[index], index }
      setTasks((prev) => prev.filter((t) => t.id !== id))
      return deleted
    },
    [problem, tasks, setTasks],
  )

  /** Reinserisce l'attività nella posizione originale */
  const restore = useCallback(({ task, index }: DeletedTask) => {
    setData((d) => {
      if (d.tasks.some((t) => t.id === task.id)) return d
      const next = [...d.tasks]
      const at = Math.min(index, next.length)
      // se nel frattempo la categoria è stata eliminata, l'attività resta senza categoria
      const ok = task.categoryId && d.categories.some((c) => c.id === task.categoryId)
      next.splice(at, 0, { ...task, categoryId: ok ? task.categoryId : null })
      return { ...d, tasks: next }
    })
  }, [setData])

  // ---------- Categorie ----------

  const addCategory = useCallback((name: string): string => {
    const id = newId()
    setData((d) => ({ ...d, categories: [...d.categories, { id, name, collapsed: false }] }))
    return id
  }, [setData])

  const renameCategory = useCallback((id: string, name: string) => {
    setData((d) => ({
      ...d,
      categories: d.categories.map((c) => (c.id === id && !c.key ? { ...c, name } : c)),
    }))
  }, [setData])

  // aprire e chiudere resta possibile anche in sola lettura (in memoria: non viene salvato)
  const setCollapsed = useCallback((id: string, collapsed: boolean) => {
    setStored((s) => ({
      ...s,
      data: { ...s.data, categories: s.data.categories.map((c) => (c.id === id ? { ...c, collapsed } : c)) },
    }))
  }, [])

  /** Elimina la categoria: le attività NON vengono eliminate, restano senza categoria */
  const removeCategory = useCallback(
    (id: string): DeletedCategory | null => {
      const index = categories.findIndex((c) => c.id === id)
      if (problem || index < 0 || categories[index].key) return null // le categorie permanenti non si eliminano
      const deleted = {
        category: categories[index],
        index,
        taskIds: tasks.filter((t) => t.categoryId === id).map((t) => t.id),
      }
      setData((d) => ({
        categories: d.categories.filter((c) => c.id !== id),
        tasks: d.tasks.map((t) => (t.categoryId === id ? { ...t, categoryId: null } : t)),
      }))
      return deleted
    },
    [problem, categories, tasks, setData],
  )

  const restoreCategory = useCallback(({ category, index, taskIds }: DeletedCategory) => {
    setData((d) => {
      if (d.categories.some((c) => c.id === category.id)) return d
      const cats = [...d.categories]
      cats.splice(Math.min(index, cats.length), 0, category)
      const ids = new Set(taskIds)
      return {
        categories: cats,
        // riassegna solo le attività ancora senza categoria
        tasks: d.tasks.map((t) => (ids.has(t.id) && t.categoryId === null ? { ...t, categoryId: category.id } : t)),
      }
    })
  }, [setData])

  return {
    problem,
    tasks,
    categories,
    ensureDay,
    add,
    edit,
    toggle,
    remove,
    restore,
    addCategory,
    renameCategory,
    setCollapsed,
    removeCategory,
    restoreCategory,
  }
}
