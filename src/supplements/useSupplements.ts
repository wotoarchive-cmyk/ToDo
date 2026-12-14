import { useCallback, useEffect, useRef, useState } from 'react'
import { todayKey } from '../lib/dates'
import { createSupplement, deleteSupplement, restoreSupplement, setTaken, updateSupplement } from './schedule'
import { loadSupplements, saveSupplements, SUPPLEMENTS_KEY, type Loaded } from './storage'
import type { SupplementData, SupplementInput } from './types'

const newId = () =>
  typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`

/** Stato degli integratori. Si scrive sullo storage solo in seguito a un'azione dell'utente. */
export function useSupplements() {
  const [loaded, setLoaded] = useState<Loaded>(loadSupplements)
  const [saveFailed, setSaveFailed] = useState(false)
  // copia sempre aggiornata, così due azioni ravvicinate non si sovrascrivono
  const current = useRef(loaded)

  const apply = useCallback((next: Loaded) => {
    current.current = next
    setLoaded(next)
  }, [])

  const mutate = useCallback(
    (change: (data: SupplementData) => SupplementData) => {
      const { data, readOnly } = current.current
      if (readOnly) return
      const next = change(data)
      if (next === data) return
      apply({ data: next, readOnly })
      setSaveFailed(!saveSupplements(next))
    },
    [apply],
  )

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === SUPPLEMENTS_KEY) apply(loadSupplements())
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [apply])

  return {
    data: loaded.data,
    readOnly: loaded.readOnly,
    saveFailed,
    create: useCallback(
      (input: SupplementInput) => {
        const id = newId()
        mutate((d) => createSupplement(d, id, input, todayKey(), Date.now()))
      },
      [mutate],
    ),
    update: useCallback(
      (id: string, input: SupplementInput) => mutate((d) => updateSupplement(d, id, input, todayKey(), Date.now())),
      [mutate],
    ),
    remove: useCallback((id: string) => mutate((d) => deleteSupplement(d, id, todayKey(), Date.now())), [mutate]),
    restore: useCallback((id: string) => mutate((d) => restoreSupplement(d, id, Date.now())), [mutate]),
    setTaken: useCallback(
      (id: string, date: string, taken: boolean) =>
        mutate((d) => setTaken(d, id, date, taken, todayKey(), Date.now())),
      [mutate],
    ),
  }
}

export type SupplementsStore = ReturnType<typeof useSupplements>
