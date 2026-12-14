import { describe, expect, it } from 'vitest'
import { adoptHabits, ensureHabits, HABITS } from './habits'
import { cat, emptyData, mk } from '../test/fixtures'
import { normalize } from './storage'
import { V2_RAW } from '../test/fixtures'

const habitsOn = (data: ReturnType<typeof emptyData>, date: string) =>
  data.tasks.filter((t) => t.habit && t.date === date)

describe('ricorrenza giornaliera di "Pratica"', () => {
  it('crea la categoria permanente e le tre abitudini per il giorno richiesto', () => {
    const d = ensureHabits(emptyData(), '2026-11-19')
    expect(d.categories).toHaveLength(1)
    expect(d.categories[0]).toMatchObject({ name: 'Pratica', key: 'pratica' })
    expect(habitsOn(d, '2026-11-19').map((t) => t.title)).toEqual(['Lettura', 'Disegno', 'Scrittura'])
    expect(habitsOn(d, '2026-11-19').every((t) => t.categoryId === d.categories[0].id && !t.completed)).toBe(true)
  })

  it('è idempotente: non genera duplicati nella stessa giornata', () => {
    let d = ensureHabits(emptyData(), '2026-11-19')
    const once = d
    for (let i = 0; i < 5; i++) d = ensureHabits(d, '2026-11-19')
    expect(d).toBe(once) // stesso oggetto: nulla da salvare
    expect(d.tasks).toHaveLength(3)
    expect(new Set(d.tasks.map((t) => t.id)).size).toBe(3)
  })

  it('ogni giorno ha abitudini con stato di completamento indipendente', () => {
    let d = ensureHabits(emptyData(), '2026-11-19')
    d = {
      ...d,
      tasks: d.tasks.map((t) => (t.habit === 'lettura' ? { ...t, completed: true } : t)),
    }
    d = ensureHabits(d, '2026-11-20')
    const oggi = habitsOn(d, '2026-11-19')
    const domani = habitsOn(d, '2026-11-20')
    expect(oggi.find((t) => t.habit === 'lettura')!.completed).toBe(true)
    expect(domani.find((t) => t.habit === 'lettura')!.completed).toBe(false)
    expect(domani).toHaveLength(HABITS.length)
    // i progressi del giorno precedente restano consultabili e invariati
    expect(oggi.map((t) => t.completed)).toEqual([true, false, false])
  })

  it('non modifica le attività esistenti né le altre attività del giorno', () => {
    const base = {
      categories: [cat('c1', 'Lavoro')],
      tasks: [mk({ id: 'x', title: 'Mail', date: '2026-11-19', categoryId: 'c1', completed: true })],
    }
    const d = ensureHabits(base, '2026-11-19')
    expect(d.tasks[0]).toBe(base.tasks[0])
    expect(d.categories[0]).toBe(base.categories[0])
  })
})

describe('migrazione delle attività esistenti di "Pratica"', () => {
  const migrated = () => adoptHabits(normalize(V2_RAW.tasks, V2_RAW.categories))

  it('adotta la categoria già esistente senza cambiarne id né stato di compressione', () => {
    const d = migrated()
    expect(d.categories).toHaveLength(1)
    expect(d.categories[0]).toMatchObject({ id: 'p-old', name: 'Pratica', key: 'pratica', collapsed: true })
  })

  it('riconosce Lettura/Disegno/Scrittura conservando gli stati di completamento', () => {
    const d = migrated()
    const oggi = Object.fromEntries(habitsOn(d, '2026-11-18').map((t) => [t.habit, t]))
    expect(oggi.lettura).toMatchObject({ id: 'h2', completed: true })
    expect(oggi.disegno).toMatchObject({ id: 'h1', completed: true })
    expect(oggi.scrittura).toMatchObject({ id: 'h3', completed: false, title: 'Scrittura' }) // titolo normalizzato
  })

  it('non crea duplicati per la giornata corrente dopo la migrazione', () => {
    const d = ensureHabits(migrated(), '2026-11-18')
    expect(habitsOn(d, '2026-11-18')).toHaveLength(3)
    expect(d.tasks.filter((t) => t.date === '2026-11-18')).toHaveLength(5)
  })

  it('conserva lo storico dei giorni precedenti, senza generare nulla nei giorni passati', () => {
    const d = ensureHabits(migrated(), '2026-11-18')
    const ieri = d.tasks.filter((t) => t.date === '2026-11-17')
    expect(ieri.map((t) => [t.id, t.completed, t.habit])).toEqual([
      ['old1', true, 'lettura'],
      ['old2', false, 'disegno'],
    ])
  })

  it('non cancella nulla: stesso numero di attività e stessi id', () => {
    const d = migrated()
    expect(d.tasks.map((t) => t.id)).toEqual(V2_RAW.tasks.map((t) => t.id))
    expect(d.tasks.filter((t) => !t.habit).map((t) => t.title)).toEqual(['Lavatrice', 'Aspirapolvere'])
  })

  it('è idempotente', () => {
    const once = migrated()
    expect(adoptHabits(once)).toBe(once)
  })

  it('con due attività omonime nello stesso giorno ne adotta una sola e conserva l\'altra', () => {
    const data = normalize(
      [
        { id: 'a', title: 'Lettura', date: '2026-11-18', completed: true, createdAt: 1, categoryId: 'p' },
        { id: 'b', title: 'lettura', date: '2026-11-18', completed: false, createdAt: 2, categoryId: 'p' },
      ],
      [{ id: 'p', name: 'Pratica', collapsed: false }],
    )
    const d = ensureHabits(adoptHabits(data), '2026-11-18')
    expect(d.tasks.filter((t) => t.habit === 'lettura')).toHaveLength(1)
    expect(d.tasks.map((t) => t.id)).toEqual(expect.arrayContaining(['a', 'b']))
  })

  it('se "Pratica" non esiste (utente nuovo) la crea', () => {
    const d = adoptHabits(emptyData())
    expect(d.categories.map((c) => c.key)).toEqual(['pratica'])
  })
})
