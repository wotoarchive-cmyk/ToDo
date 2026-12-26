import { beforeEach, describe, expect, it } from 'vitest'
import { loadData, saveData, STORAGE_KEY } from './storage'
import { ensureHabits } from './habits'
import { V2_RAW } from '../test/fixtures'

const V1_RAW = {
  v: 1,
  tasks: [{ id: 'x1', title: 'Vecchia', date: '2026-11-10', completed: true, createdAt: 1 }],
}

beforeEach(() => localStorage.clear())

describe('migrazione sicura e reversibile dello storage', () => {
  it('v2 → v3: legge i dati v2, li adotta e NON tocca la chiave v2', () => {
    const rawV2 = JSON.stringify(V2_RAW)
    localStorage.setItem('todo:v2', rawV2)

    const data = loadData()
    expect(data.tasks).toHaveLength(7)
    expect(data.tasks.find((t) => t.id === 'h2')).toMatchObject({ habit: 'lettura', completed: true })

    saveData(ensureHabits(data, '2026-11-18'))
    expect(localStorage.getItem('todo:v2')).toBe(rawV2) // byte per byte identica: reversibile
    const v3 = JSON.parse(localStorage.getItem(STORAGE_KEY)!)
    expect(v3.v).toBe(3)
    expect(v3.tasks).toHaveLength(7) // nessun duplicato per oggi
  })

  it('v1 → v3: i dati della primissima versione restano disponibili e la chiave v1 resta intatta', () => {
    const rawV1 = JSON.stringify(V1_RAW)
    localStorage.setItem('todo:v1', rawV1)
    const data = loadData()
    expect(data.tasks.map((t) => [t.id, t.completed, t.categoryId, t.habit])).toEqual([['x1', true, null, null]])
    saveData(data)
    expect(localStorage.getItem('todo:v1')).toBe(rawV1)
  })

  it('con v3 presente ha la precedenza e non rilegge v2', () => {
    localStorage.setItem('todo:v2', JSON.stringify(V2_RAW))
    saveData(ensureHabits(loadData(), '2026-11-18'))
    const first = loadData()
    const second = loadData()
    expect(second).toEqual(first)
    expect(second.tasks).toHaveLength(7)
  })

  it('un v3 danneggiato non viene sostituito dai dati v2 e resta com’è', () => {
    localStorage.setItem('todo:v2', JSON.stringify(V2_RAW))
    localStorage.setItem(STORAGE_KEY, '{non è json')
    expect(loadData().tasks).toEqual([])
    expect(localStorage.getItem(STORAGE_KEY)).toBe('{non è json')
  })

  it('a ogni riapertura la rigenerazione del giorno non crea duplicati', () => {
    localStorage.setItem('todo:v2', JSON.stringify(V2_RAW))
    for (let i = 0; i < 4; i++) {
      saveData(ensureHabits(loadData(), '2026-11-18')) // simula riavvii ripetuti
    }
    const d = loadData()
    expect(d.tasks.filter((t) => t.date === '2026-11-18' && t.habit)).toHaveLength(3)
    expect(d.tasks).toHaveLength(7)
  })

  it('senza dati salvati parte vuoto', () => {
    expect(loadData().tasks).toEqual([])
  })
})
