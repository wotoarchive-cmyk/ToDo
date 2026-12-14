import { beforeEach, describe, expect, it } from 'vitest'
import { act, renderHook } from '@testing-library/react'
import { useTasks } from './useTasks'
import { V2_RAW } from '../test/fixtures'

beforeEach(() => {
  localStorage.clear()
  localStorage.setItem('todo:v2', JSON.stringify(V2_RAW))
})

describe('protezione di Pratica e delle abitudini', () => {
  it('le abitudini non si possono eliminare', () => {
    const { result } = renderHook(() => useTasks())
    const before = result.current.tasks.length
    let deleted: unknown
    act(() => {
      deleted = result.current.remove('h2')
    })
    expect(deleted).toBeNull()
    expect(result.current.tasks).toHaveLength(before)
  })

  it('le abitudini non si possono modificare né spostare di categoria, ma si possono completare', () => {
    const { result } = renderHook(() => useTasks())
    act(() => result.current.edit('h3', 'Altro titolo', null))
    expect(result.current.tasks.find((t) => t.id === 'h3')).toMatchObject({ title: 'Scrittura', categoryId: 'p-old' })
    act(() => result.current.toggle('h3'))
    expect(result.current.tasks.find((t) => t.id === 'h3')!.completed).toBe(true)
  })

  it('la categoria Pratica non si può eliminare né rinominare', () => {
    const { result } = renderHook(() => useTasks())
    let deleted: unknown
    act(() => {
      deleted = result.current.removeCategory('p-old')
    })
    expect(deleted).toBeNull()
    act(() => result.current.renameCategory('p-old', 'Altro'))
    expect(result.current.categories.find((c) => c.id === 'p-old')).toMatchObject({ name: 'Pratica', key: 'pratica' })
  })

  it('completare Lettura oggi non completa Lettura di domani; ensureDay è idempotente', () => {
    const { result } = renderHook(() => useTasks())
    act(() => {
      result.current.ensureDay('2026-11-19')
      result.current.ensureDay('2026-11-19')
      result.current.ensureDay('2026-11-18')
    })
    const lettura = (d: string) => result.current.tasks.filter((t) => t.date === d && t.habit === 'lettura')
    expect(lettura('2026-11-18')).toHaveLength(1)
    expect(lettura('2026-11-19')).toHaveLength(1)
    expect(lettura('2026-11-18')[0].completed).toBe(true) // già completata nei dati reali
    expect(lettura('2026-11-19')[0].completed).toBe(false)
    act(() => result.current.toggle(lettura('2026-11-19')[0].id))
    expect(lettura('2026-11-19')[0].completed).toBe(true)
    expect(lettura('2026-11-18')[0].completed).toBe(true)
    expect(result.current.tasks.filter((t) => t.date === '2026-11-17')).toHaveLength(2) // giorno passato invariato
  })

  it('le normali attività e categorie si eliminano ancora; i dati sono salvati in v3', () => {
    const { result } = renderHook(() => useTasks())
    let id = ''
    act(() => {
      id = result.current.addCategory('Lavoro')
    })
    act(() => result.current.add('Mail', '2026-11-18', id))
    act(() => {
      result.current.removeCategory(id)
    })
    expect(result.current.categories.find((c) => c.id === id)).toBeUndefined()
    expect(result.current.tasks.find((t) => t.title === 'Mail')).toMatchObject({ categoryId: null })
    expect(JSON.parse(localStorage.getItem('todo:v3')!).v).toBe(3)
  })
})
