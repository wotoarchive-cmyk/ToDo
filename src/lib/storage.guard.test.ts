import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { loadData, loadTasks, saveData, STORAGE_KEY } from './storage'
import { UNSAFE, VALID_RAW } from '../test/unsafeStorage'
import { V2_RAW } from '../test/fixtures'

beforeEach(() => localStorage.clear())
afterEach(() => vi.restoreAllMocks())

const raw = () => localStorage.getItem(STORAGE_KEY)
const other = { tasks: [], categories: [] }

describe.each(UNSAFE)('unsafe todo:v3: %s', (_name, content, problem) => {
  beforeEach(() => {
    localStorage.setItem('todo:v2', JSON.stringify(V2_RAW))
    localStorage.setItem(STORAGE_KEY, content)
  })

  it('is reported and never replaced by v2 data', () => {
    const loaded = loadTasks()
    expect(loaded.problem).toBe(problem)
    expect(loaded.data.tasks.map((t) => t.id)).not.toContain('u1')
    expect(raw()).toBe(content)
  })

  it('refuses to be overwritten', () => {
    expect(saveData(other)).toBe(false)
    expect(raw()).toBe(content)
  })
})

describe('what can be shown from unsafe data', () => {
  it('shows the readable records of partially valid data', () => {
    localStorage.setItem(STORAGE_KEY, UNSAFE.find(([n]) => n === 'task with a wrong type')![1])
    expect(loadData().tasks.map((t) => t.id)).toEqual(['a'])
  })

  it('interprets nothing from a future version', () => {
    localStorage.setItem(STORAGE_KEY, UNSAFE.find(([n]) => n === 'future schema version')![1])
    expect(loadData()).toEqual({ tasks: [], categories: [] })
  })

  it('is read-only when storage cannot be read at all', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('denied', 'SecurityError')
    })
    expect(loadTasks().problem).toBe('unavailable')
    expect(saveData(other)).toBe(false)
  })
})

describe('valid data stays writable', () => {
  it('loads and saves', () => {
    localStorage.setItem(STORAGE_KEY, VALID_RAW)
    const { data, problem } = loadTasks()
    expect(problem).toBeNull()
    expect(saveData({ ...data, tasks: [{ ...data.tasks[0], completed: true }] })).toBe(true)
    expect(loadTasks().data.tasks[0].completed).toBe(true)
  })

  it('accepts absent optional fields and keeps extra task fields', () => {
    const content = JSON.stringify({
      v: 3,
      tasks: [{ id: 'a', title: 'A', date: '2026-11-18', completed: false, createdAt: 1, note: 'kept' }],
      categories: [{ id: 'c1', name: 'C' }],
    })
    localStorage.setItem(STORAGE_KEY, content)
    const { data, problem } = loadTasks()
    expect(problem).toBeNull()
    saveData(data)
    expect(JSON.parse(raw()!).tasks[0].note).toBe('kept')
  })

  it('starts empty and writable without saved data', () => {
    expect(loadTasks()).toMatchObject({ problem: null, data: { tasks: [] } })
  })

  it('a full storage is not reported as blocked (unchanged behaviour)', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('full', 'QuotaExceededError')
    })
    expect(saveData(other)).toBe(true)
  })
})

describe('legacy migrations', () => {
  const v1 = JSON.stringify({ v: 1, tasks: [{ id: 'x', title: 'Old', date: '2026-11-10', completed: true, createdAt: 1 }] })

  it.each([
    ['todo:v1', v1, 1],
    ['todo:v2', JSON.stringify(V2_RAW), V2_RAW.tasks.length],
  ])('%s migrates and the old key is left as it was', (key, content, count) => {
    localStorage.setItem(key, content)
    const { data, problem } = loadTasks()
    expect(problem).toBeNull()
    expect(data.tasks).toHaveLength(count)
    expect(saveData(data)).toBe(true)
    expect(localStorage.getItem(key)).toBe(content)
  })

  it.each([
    ['damaged v2', '{"v":2,', 'corrupt'],
    ['v2 with a bad task', JSON.stringify({ v: 2, tasks: [null], categories: [] }), 'partial'],
  ])('%s is not migrated, and v1 does not take its place', (_name, content, problem) => {
    localStorage.setItem('todo:v1', v1)
    localStorage.setItem('todo:v2', content)
    const loaded = loadTasks()
    expect(loaded.problem).toBe(problem)
    expect(loaded.data.tasks).toEqual([])
    expect(saveData(loaded.data)).toBe(false)
    expect(raw()).toBeNull()
  })
})
