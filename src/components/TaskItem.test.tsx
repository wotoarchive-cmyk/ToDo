import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { TaskItem } from './TaskItem'

afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

const task = { id: 'a', title: 'Synthetic', date: '2026-11-18', completed: false, createdAt: 1, categoryId: null, habit: null }

describe('read-only while a completion is still animating', () => {
  it('goes back to the saved state, because that change will not happen', () => {
    vi.useFakeTimers() // il completamento resta in sospeso: non si avanza il tempo
    const ui = (locked: boolean) => <TaskItem task={task} locked={locked} onToggle={() => {}} onEdit={() => {}} />
    const view = render(ui(false))
    fireEvent.click(screen.getByRole('checkbox'))
    expect(screen.getByRole('checkbox').getAttribute('aria-checked')).toBe('true')

    view.rerender(ui(true))
    const box = screen.getByRole('checkbox') as HTMLButtonElement
    expect(box.getAttribute('aria-checked')).toBe('false')
    expect(box.disabled).toBe(true)
    expect(screen.queryByRole('button', { name: 'Synthetic' })).toBeNull()
  })
})
