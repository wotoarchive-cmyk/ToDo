import { beforeEach, describe, expect, it, vi } from 'vitest'
import { loadSupplements, saveSupplements, SUPPLEMENTS_KEY } from './storage'
import { createSupplement, setTaken, updateSupplement } from './schedule'
import { emptySupplements, type SupplementInput } from './types'
import { loadData, saveData } from '../lib/storage'
import { buildRecover } from '../lib/recover'
import { V2_RAW } from '../test/fixtures'

const input: SupplementInput = {
  name: 'Magnesio',
  color: '#2563eb',
  active: true,
  weekdays: [0, 1, 2, 3, 4, 5, 6],
  time: '08:00',
  startDate: null,
  endDate: null,
}
const sample = () => setTaken(createSupplement(emptySupplements(), 'a', input, '2026-12-01', 1), 'a', '2026-12-02', true, '2026-12-04', 2)

beforeEach(() => {
  localStorage.clear()
  vi.restoreAllMocks()
})

describe('persistenza degli integratori', () => {
  it('senza dati parte vuoto, senza scrivere nulla', () => {
    expect(loadSupplements()).toEqual({ data: emptySupplements(), readOnly: false })
    expect(localStorage.length).toBe(0)
  })

  it('sopravvive al riavvio, storico e versioni compresi', () => {
    const d = updateSupplement(sample(), 'a', { ...input, weekdays: [1] }, '2026-12-04', 3)
    expect(saveSupplements(d)).toBe(true)
    expect(loadSupplements()).toEqual({ data: d, readOnly: false })
    expect(JSON.parse(localStorage.getItem(SUPPLEMENTS_KEY)!).v).toBe(1)
  })

  it.each([
    ['JSON danneggiato', '{non è json'],
    ['versione futura', JSON.stringify({ v: 2, supplements: [], records: [] })],
    ['elenco mancante', JSON.stringify({ v: 1, supplements: [] })],
    ['integratore non valido', JSON.stringify({ v: 1, supplements: [{ id: 'x' }], records: [] })],
    ['registrazione non valida', JSON.stringify({ v: 1, supplements: [], records: [{ date: 3 }] })],
  ])('%s: sola lettura, il contenuto originale resta intatto', (_, raw) => {
    localStorage.setItem(SUPPLEMENTS_KEY, raw)
    expect(loadSupplements().readOnly).toBe(true)
    expect(localStorage.getItem(SUPPLEMENTS_KEY)).toBe(raw)
  })

  it('registrazioni duplicate: ne resta una in memoria e il file non viene riscritto', () => {
    const d = sample()
    saveSupplements({ ...d, records: [...d.records, ...d.records] })
    const res = loadSupplements()
    expect(res.data.records).toHaveLength(1)
    expect(res.readOnly).toBe(true)
  })

  it('le parti valide restano leggibili anche se una voce è rovinata', () => {
    const d = sample()
    localStorage.setItem(SUPPLEMENTS_KEY, JSON.stringify({ v: 1, supplements: [...d.supplements, null], records: d.records }))
    expect(loadSupplements()).toMatchObject({ readOnly: true, data: { supplements: [{ id: 'a' }] } })
  })

  it('segnala il salvataggio fallito', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('QuotaExceededError')
    })
    expect(saveSupplements(sample())).toBe(false)
  })

  it('i dati v1 già salvati dagli utenti restano integri e leggibili in scrittura', () => {
    const legacyRaw = JSON.stringify({
      v: 1,
      supplements: [
        {
          id: 'old',
          name: 'Magnesio',
          color: '#2563eb',
          createdAt: 100,
          updatedAt: 100,
          deletedOn: null,
          schedules: [
            {
              effectiveFrom: '2026-12-01',
              active: true,
              weekdays: [0, 1, 2, 3, 4, 5, 6],
              time: '08:00',
              startDate: null,
              endDate: null,
            },
          ],
        },
      ],
      records: [
        {
          supplementId: 'old',
          date: '2026-12-02',
          status: 'taken',
          completedAt: 200,
          updatedAt: 200,
        },
      ],
    })
    localStorage.setItem(SUPPLEMENTS_KEY, legacyRaw)
    const loaded = loadSupplements()
    expect(loaded.readOnly).toBe(false)
    expect(loaded.data.supplements).toHaveLength(1)
    expect(loaded.data.records).toEqual([
      { supplementId: 'old', date: '2026-12-02', status: 'taken', completedAt: 200, updatedAt: 200 },
    ])
    expect(localStorage.getItem(SUPPLEMENTS_KEY)).toBe(legacyRaw)
  })
})

describe('isolamento dalle attività', () => {
  it('non tocca le chiavi delle attività (v1, v2, v3) né "Da recuperare"', () => {
    localStorage.setItem('todo:v1', '{"v":1,"tasks":[]}')
    localStorage.setItem('todo:v2', JSON.stringify(V2_RAW))
    saveData(loadData())
    const before = ['todo:v1', 'todo:v2', 'todo:v3'].map((k) => localStorage.getItem(k))
    const recover = buildRecover(loadData().tasks, '2026-12-04')

    saveSupplements(sample())
    loadSupplements()

    expect(['todo:v1', 'todo:v2', 'todo:v3'].map((k) => localStorage.getItem(k))).toEqual(before)
    expect(buildRecover(loadData().tasks, '2026-12-04')).toEqual(recover)
    expect(SUPPLEMENTS_KEY).toBe('todo:supplements:v1')
  })

  it('salvare le attività non tocca gli integratori', () => {
    saveSupplements(sample())
    const raw = localStorage.getItem(SUPPLEMENTS_KEY)
    saveData(loadData())
    expect(localStorage.getItem(SUPPLEMENTS_KEY)).toBe(raw)
  })
})
