import { describe, expect, it } from 'vitest'
import { buildView } from './view'
import { cat, mk } from '../test/fixtures'

const D = '2026-11-18'
const cats = [cat('c1', 'Università'), cat('c2', 'Lavoro')]

describe('regole di visualizzazione delle categorie', () => {
  it('con almeno un\'attività non completata la categoria sta SOLO in "Da fare", con tutte le attività', () => {
    const tasks = [
      mk({ id: '1', title: 'A', date: D, categoryId: 'c1', completed: true }),
      mk({ id: '2', title: 'B', date: D, categoryId: 'c1', completed: false }),
      mk({ id: '3', title: 'C', date: D, categoryId: 'c1', completed: true }),
    ]
    const v = buildView(tasks, cats)
    expect(v.todo.groups).toHaveLength(1)
    expect(v.todo.groups[0].tasks.map((t) => t.title)).toEqual(['A', 'B', 'C']) // incluse le completate, ordine originale
    expect(v.done.groups).toHaveLength(0) // mai duplicata
    expect(v.todo.groups[0]).toMatchObject({ done: 2, total: 3 })
  })

  it('quando tutte le attività sono completate la categoria passa SOLO in "Completate"', () => {
    const tasks = [
      mk({ id: '1', title: 'A', date: D, categoryId: 'c1', completed: true }),
      mk({ id: '2', title: 'B', date: D, categoryId: 'c1', completed: true }),
    ]
    const v = buildView(tasks, cats)
    expect(v.todo.groups).toHaveLength(0)
    expect(v.done.groups).toHaveLength(1)
    expect(v.done.groups[0]).toMatchObject({ done: 2, total: 2 })
  })

  it('completare l\'ultima attività sposta la categoria, scompletarne una la riporta in "Da fare"', () => {
    const base = [
      mk({ id: '1', title: 'A', date: D, categoryId: 'c1', completed: true }),
      mk({ id: '2', title: 'B', date: D, categoryId: 'c1', completed: false }),
    ]
    expect(buildView(base, cats).todo.groups).toHaveLength(1)
    const allDone = base.map((t) => ({ ...t, completed: true }))
    expect(buildView(allDone, cats).done.groups).toHaveLength(1)
    const reopened = allDone.map((t, i) => (i === 0 ? { ...t, completed: false } : t))
    const v = buildView(reopened, cats)
    expect(v.todo.groups).toHaveLength(1)
    expect(v.done.groups).toHaveLength(0)
  })

  it('nessuna categoria compare mai in entrambe le sezioni', () => {
    // tutte le combinazioni di stati per 3 attività in 2 categorie
    for (let mask = 0; mask < 64; mask++) {
      const tasks = [0, 1, 2, 3, 4, 5].map((i) =>
        mk({ id: String(i), title: `t${i}`, date: D, categoryId: i < 3 ? 'c1' : 'c2', completed: !!(mask & (1 << i)) }),
      )
      const v = buildView(tasks, cats)
      const todoIds = v.todo.groups.map((g) => g.category.id)
      const doneIds = v.done.groups.map((g) => g.category.id)
      expect(todoIds.filter((id) => doneIds.includes(id))).toEqual([])
      expect(todoIds.length + doneIds.length).toBe(2)
    }
  })

  it('le attività senza categoria si comportano come prima', () => {
    const tasks = [
      mk({ id: '1', title: 'Libera aperta', date: D }),
      mk({ id: '2', title: 'Libera chiusa', date: D, completed: true }),
    ]
    const v = buildView(tasks, cats)
    expect(v.todo.loose.map((t) => t.title)).toEqual(['Libera aperta'])
    expect(v.done.loose.map((t) => t.title)).toEqual(['Libera chiusa'])
    expect(v.pendingCount).toBe(1)
    expect(v.doneSectionCount).toBe(1)
  })

  it('i contatori sono completate/totale e le categorie senza attività nel giorno non compaiono', () => {
    const tasks = [
      mk({ id: '1', title: 'A', date: D, categoryId: 'c1', completed: true }),
      mk({ id: '2', title: 'B', date: D, categoryId: 'c1' }),
    ]
    const v = buildView(tasks, cats)
    expect(v.todo.groups.map((g) => `${g.done}/${g.total}`)).toEqual(['1/2'])
    expect(v.todo.groups.map((g) => g.category.id)).not.toContain('c2')
  })

  it('un riferimento a una categoria inesistente ricade tra le attività senza categoria', () => {
    const v = buildView([mk({ id: '1', title: 'Orfana', date: D, categoryId: 'non-esiste' })], cats)
    expect(v.todo.loose).toHaveLength(1)
  })
})
