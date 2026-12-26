import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import App from './App'
import { cat, mk } from './test/fixtures'

// "Oggi" = giovedì 19 novembre 2026 (solo Date finta: i timer dell'animazione restano reali)
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 10, 19, 10, 0) })
  localStorage.clear()
  localStorage.setItem(
    'todo:v3',
    JSON.stringify({
      v: 3,
      categories: [cat('c1', 'Lavoro')],
      tasks: [
        mk({ id: 'y1', title: 'Bollette', date: '2026-11-18', categoryId: 'c1' }),
        mk({ id: 'y2', title: 'Spesa', date: '2026-11-18', completed: true }),
        mk({ id: 'o1', title: 'Dentista', date: '2026-11-15' }),
        mk({ id: 't1', title: 'Telefonata', date: '2026-11-19' }),
      ],
    }),
  )
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

const region = () => screen.queryByRole('region', { name: 'Catch up' })
const openRecover = () => fireEvent.click(within(region()!).getByRole('button', { name: /^Catch up/ }))
const recoverTitles = () => (region() ? within(region()!).queryAllByRole('listitem').map((li) => li.textContent) : [])
const stored = () => JSON.parse(localStorage.getItem('todo:v3')!).tasks as { id: string; completed: boolean; date: string }[]
const checkbox = (root: HTMLElement, title: string) =>
  within(within(root).getByText(title).closest('li')!).getByRole('checkbox')
const prev = () => fireEvent.click(screen.getByLabelText('Previous day'))
const next = () => fireEvent.click(screen.getByLabelText('Next day'))

describe('Da recuperare', () => {
  it('mostra le attività non completate dei giorni passati, raggruppate per data; esclude completate e di oggi', () => {
    render(<App />)
    expect(within(region()!).getByText('2')).toBeTruthy() // contatore
    openRecover()
    expect(recoverTitles()).toEqual(['Bollette', 'Dentista'])
    expect(within(region()!).getByRole('heading', { name: 'Yesterday' })).toBeTruthy()
    expect(within(region()!).getByRole('heading', { name: /^Sunday,? 15 November$/ })).toBeTruthy()
    expect(within(region()!).queryByText('Spesa')).toBeNull() // già completata
    expect(within(region()!).queryByText('Telefonata')).toBeNull() // di oggi
  })

  it("completarla da \"Da recuperare\" aggiorna l'attività originale nel suo giorno", () => {
    // timer finti: act() esegue anche il salvataggio prima che si legga localStorage
    vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'], now: new Date(2026, 10, 19, 10, 0) })
    render(<App />)
    openRecover()
    fireEvent.click(checkbox(region()!, 'Bollette'))
    act(() => vi.advanceTimersByTime(320))
    expect(recoverTitles()).toEqual(['Dentista'])
    expect(stored().find((t) => t.id === 'y1')).toMatchObject({ completed: true, date: '2026-11-18' })
    expect(stored()).toHaveLength(4 + 3) // + le 3 abitudini di oggi, nessuna copia

    prev() // ieri: Bollette risulta completata nella sua categoria
    expect(screen.getByRole('heading', { name: 'Yesterday' })).toBeTruthy()
    const done = screen.getByRole('heading', { name: /^Completed/ }).closest('section')!
    expect(within(done).getByText('Bollette')).toBeTruthy()
  })

  it('completarla nel giorno originale la toglie da "Da recuperare"; riaprirla la fa ricomparire', async () => {
    render(<App />)
    prev()
    expect(region()).toBeNull() // non si mostra nei giorni diversi da oggi
    const todo = screen.getByRole('heading', { name: /^To do/ }).closest('section')!
    fireEvent.click(checkbox(todo, 'Bollette'))
    await waitFor(() => expect(stored().find((t) => t.id === 'y1')!.completed).toBe(true))
    // riapro Spesa, già completata ieri
    const done = screen.getByRole('heading', { name: /^Completed/ }).closest('section')!
    fireEvent.click(checkbox(done, 'Spesa'))
    await waitFor(() => expect(stored().find((t) => t.id === 'y2')!.completed).toBe(false))

    next() // oggi
    openRecover()
    expect(recoverTitles()).toEqual(['Spesa', 'Dentista'])
  })

  it('nessun duplicato navigando avanti e indietro o rimontando l\'app', () => {
    const { unmount } = render(<App />)
    prev()
    prev()
    next()
    next()
    openRecover()
    expect(recoverTitles()).toEqual(['Bollette', 'Dentista'])
    expect(screen.getAllByText('Bollette')).toHaveLength(1)
    unmount()
    render(<App />) // riapertura: la preferenza "aperta" è ricordata
    expect(recoverTitles()).toEqual(['Bollette', 'Dentista'])
    expect(stored().filter((t) => t.id === 'y1')).toHaveLength(1)
  })

  it('al cambio di data del dispositivo la lista si ricalcola (le attività di ieri entrano)', () => {
    render(<App />)
    vi.setSystemTime(new Date(2026, 10, 20, 8, 0))
    act(() => {
      document.dispatchEvent(new Event('visibilitychange'))
    })
    openRecover()
    expect(recoverTitles()).toEqual(['Telefonata', 'Bollette', 'Dentista'])
    // le abitudini di Pratica non completate ieri non vengono recuperate
    expect(within(region()!).queryByText('Reading')).toBeNull()
  })

  it('è nascosta quando non ci sono attività da recuperare', () => {
    localStorage.setItem(
      'todo:v3',
      JSON.stringify({ v: 3, categories: [], tasks: [mk({ id: 't1', title: 'Telefonata', date: '2026-11-19' })] }),
    )
    render(<App />)
    expect(region()).toBeNull()
    expect(screen.queryByText('Catch up')).toBeNull()
  })
})
