import { beforeEach, describe, expect, it } from 'vitest'
import { adoptHabits, ensureHabits } from './habits'
import { loadData, saveData, STORAGE_KEY } from './storage'
import { cat, mk } from '../test/fixtures'
import type { Data } from '../types'

// Data written by the Italian version of the app: same keys, Italian system names
const italianV3 = {
  v: 3,
  categories: [cat('cat-pratica', 'Pratica', { key: 'pratica' }), cat('c1', 'Lavoro')],
  tasks: [
    mk({ id: 'h1', title: 'Lettura', date: '2026-11-18', completed: true, categoryId: 'cat-pratica', habit: 'lettura' }),
    mk({ id: 'h2', title: 'Disegno', date: '2026-11-18', categoryId: 'cat-pratica', habit: 'disegno' }),
    mk({ id: 'h3', title: 'Scrittura', date: '2026-11-17', categoryId: 'cat-pratica', habit: 'scrittura' }),
    mk({ id: 'u1', title: 'Lettura', date: '2026-11-18', categoryId: 'c1' }),
  ],
}

beforeEach(() => localStorage.clear())

describe('data saved by the Italian version', () => {
  it('shows the built-in category and habits in English, keeping ids and completion', () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(italianV3))
    const data = loadData()
    expect(data.categories[0]).toMatchObject({ id: 'cat-pratica', name: 'Practice', key: 'pratica' })
    expect(data.tasks.filter((t) => t.habit).map((t) => [t.id, t.title, t.completed])).toEqual([
      ['h1', 'Reading', true],
      ['h2', 'Drawing', false],
      ['h3', 'Writing', false],
    ])
  })

  it('leaves names typed by the user untouched', () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(italianV3))
    const data = loadData()
    expect(data.categories[1].name).toBe('Lavoro')
    expect(data.tasks.find((t) => t.id === 'u1')).toMatchObject({ title: 'Lettura', habit: null })
  })

  it('is stable across restarts and does not duplicate habits', () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(italianV3))
    saveData(ensureHabits(loadData(), '2026-11-18'))
    const again = loadData()
    expect(adoptHabits(again)).toBe(again)
    expect(again.tasks.filter((t) => t.habit && t.date === '2026-11-18')).toHaveLength(3)
  })
})

describe('adopting a hand-made category without the permanent key', () => {
  const data = (names: string[]): Data => ({ categories: names.map((n, i) => cat(`c${i}`, n)), tasks: [] })

  it('adopts one called "Practice"', () => {
    const d = adoptHabits(data(['practice']))
    expect(d.categories).toEqual([cat('c0', 'Practice', { key: 'pratica' })])
  })

  it('prefers the legacy "Pratica" over an unrelated "Practice"', () => {
    const d = adoptHabits(data(['Practice', 'Pratica']))
    expect(d.categories.map((c) => [c.id, c.key])).toEqual([['c0', undefined], ['c1', 'pratica']])
  })
})
