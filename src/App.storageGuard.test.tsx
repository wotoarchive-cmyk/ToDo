import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, renderHook, screen } from '@testing-library/react'
import App from './App'
import { useTasks } from './hooks/useTasks'
import { UNSAFE, VALID_RAW } from './test/unsafeStorage'
import { V2_RAW } from './test/fixtures'

const KEY = 'todo:v3'
const raw = () => localStorage.getItem(KEY)
const stale = JSON.stringify(V2_RAW)

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 10, 18, 14, 0) })
  localStorage.clear()
  window.history.replaceState(null, '')
})
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.useRealTimers()
})

const warning = () => screen.queryByRole('alert')
const addButton = () => screen.queryByRole('button', { name: 'New task' })
const checkboxes = () => screen.queryAllByRole('checkbox') as HTMLButtonElement[]

describe.each(UNSAFE)('app with unsafe todo:v3: %s', (_name, content) => {
  it('warns, offers no editing and leaves the content untouched across reloads', () => {
    localStorage.setItem('todo:v2', stale)
    localStorage.setItem(KEY, content)
    const writes = vi.spyOn(Storage.prototype, 'setItem')

    for (let reload = 0; reload < 3; reload++) {
      render(<App />)
      expect(warning()?.textContent).toContain('can’t be changed')
      expect(addButton()).toBeNull()
      expect((screen.getByRole('button', { name: 'Categories' }) as HTMLButtonElement).disabled).toBe(true)
      checkboxes().forEach((box) => {
        expect(box.disabled).toBe(true)
        fireEvent.click(box)
      })
      expect(screen.queryByRole('button', { name: 'Synthetic A' })).toBeNull()
      fireEvent.click(screen.getByRole('button', { name: 'Next day' }))
      cleanup()
    }

    expect(writes.mock.calls.filter(([k]) => /^todo:v\d$/.test(String(k)))).toEqual([])
    expect(raw()).toBe(content)
    expect(localStorage.getItem('todo:v2')).toBe(stale)
  })
})

describe.each(UNSAFE)('task actions while blocked: %s', (_name, content) => {
  it('create, edit, complete, delete and category changes do nothing', () => {
    localStorage.setItem(KEY, content)
    const { result } = renderHook(() => useTasks())
    const before = structuredClone({ tasks: result.current.tasks, categories: result.current.categories })
    const id = before.tasks[0]?.id ?? 'a'
    const task = { id: 'z', title: 'Z', date: '2026-11-18', completed: false, createdAt: 1, categoryId: null, habit: null }

    act(() => {
      result.current.ensureDay('2026-11-19')
      result.current.add('New', '2026-11-18', null)
      result.current.edit(id, 'Changed', null)
      result.current.toggle(id)
      expect(result.current.remove(id)).toBeNull()
      result.current.restore({ task, index: 0 })
      result.current.addCategory('New category')
      result.current.renameCategory('c1', 'Changed')
      expect(result.current.removeCategory('c1')).toBeNull()
      result.current.restoreCategory({ category: { id: 'z', name: 'Z', collapsed: false }, index: 0, taskIds: [] })
    })

    expect({ tasks: result.current.tasks, categories: result.current.categories }).toEqual(before)
    expect(raw()).toBe(content)
  })
})

describe('partially valid data', () => {
  const content = UNSAFE.find(([n]) => n === 'task with a wrong type')![1]

  it('shows what can be read, and a collapsed category can still be opened without saving', () => {
    const collapsed = content.replace('"collapsed":false', '"collapsed":true')
    localStorage.setItem(KEY, collapsed)
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: /^Synthetic category/ }))
    expect(screen.getByText('Synthetic A')).toBeTruthy()
    expect(raw()).toBe(collapsed)
  })

  it('supplements stay usable while tasks are blocked', () => {
    localStorage.setItem(KEY, content)
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: /^Supplements/ }))
    expect((screen.getByRole('button', { name: 'Manage' }) as HTMLButtonElement).disabled).toBe(false)
    expect(raw()).toBe(content)
  })
})

describe('newer data appearing while the app is open', () => {
  const newer = UNSAFE.find(([n]) => n === 'future schema version')![1]

  it('blocks the app and closes an open task sheet', () => {
    localStorage.setItem(KEY, VALID_RAW)
    render(<App />)
    fireEvent.click(addButton()!)
    act(() => {
      localStorage.setItem(KEY, newer)
      window.dispatchEvent(new StorageEvent('storage', { key: KEY }))
    })
    expect(warning()).toBeTruthy()
    expect(screen.queryByRole('dialog', { name: 'Task' })).toBeNull()
    expect(raw()).toBe(newer)
  })

  it('is not overwritten even if no storage event arrived', () => {
    localStorage.setItem(KEY, VALID_RAW)
    const { result } = renderHook(() => useTasks())
    localStorage.setItem(KEY, newer)
    act(() => result.current.add('Late', '2026-11-18', null))
    expect(raw()).toBe(newer)
    expect(result.current.problem).toBe('unsupported')
  })
})

describe('valid data', () => {
  it('has no warning, and adding and completing are saved across a reload', () => {
    localStorage.setItem(KEY, VALID_RAW)
    const { result, unmount } = renderHook(() => useTasks())
    expect(result.current.problem).toBeNull()
    act(() => result.current.add('New', '2026-11-18', null))
    act(() => result.current.toggle('a'))
    unmount()

    render(<App />)
    expect(warning()).toBeNull()
    expect(addButton()).toBeTruthy()
    expect(screen.getByText('New')).toBeTruthy()
    expect(JSON.parse(raw()!).tasks.find((t: { id: string }) => t.id === 'a').completed).toBe(true)
  })
})
