import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import App from './App'
import { V2_RAW } from './test/fixtures'

// "Oggi" = 18 novembre 2026, come nei dati reali del telefono (solo Date finta, i timer restano reali)
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 10, 18, 14, 0) })
  localStorage.clear()
  localStorage.setItem('todo:v2', JSON.stringify(V2_RAW))
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

const section = (title: string) =>
  screen.queryByRole('heading', { name: new RegExp(`^${title}`, 'i') })?.closest('section') ?? null
/** Il gruppo ad albero "Pratica" dentro una sezione (esclude le attività senza categoria) */
const group = (root: HTMLElement | null) => root?.querySelector<HTMLElement>('.cat') ?? null
const names = (root: HTMLElement | null) =>
  root ? within(root).queryAllByText(/^Practice$/).length : 0

describe('schermata con i dati reali (Pratica già esistente)', () => {
  it('mostra Pratica una sola volta, in "Da fare", con le 3 abitudini e senza duplicati', async () => {
    render(<App />)
    const todo = section('To do')!
    // la categoria era compressa nei dati reali: la si apre per vedere i figli
    expect(names(todo)).toBe(1)
    expect(section('Completed')?.textContent ?? '').not.toContain('Practice')

    fireEvent.click(within(todo).getByRole('button', { name: /^Practice/ }))
    const g = group(todo)!
    expect(within(g).getAllByRole('listitem').map((li) => li.textContent)).toEqual(['Drawing', 'Reading', 'Writing']) // adottate, nessun duplicato
    expect(within(g).getByText('2/3')).toBeTruthy()

    // stati di completamento conservati: Disegno e Lettura completate, Scrittura no
    const checks = within(g).getAllByRole('checkbox')
    expect(checks.map((c) => c.getAttribute('aria-checked'))).toEqual(['true', 'true', 'false'])
  })

  it('le abitudini non sono modificabili (nessun pulsante di modifica sul testo)', () => {
    render(<App />)
    const todo = section('To do')!
    fireEvent.click(within(todo).getByRole('button', { name: /^Practice/ }))
    expect(within(todo).getByText('Writing').tagName).toBe('SPAN')
    expect(screen.queryByRole('button', { name: 'Writing' })).toBeNull()
  })

  it('completando l\'ultima abitudine l\'intera categoria passa in "Completate" e torna in "Da fare" se riaperta', async () => {
    render(<App />)
    let todo = section('To do')!
    fireEvent.click(within(todo).getByRole('button', { name: /^Practice/ }))
    fireEvent.click(within(group(todo)!).getAllByRole('checkbox')[2]) // Scrittura

    await waitFor(() => expect(section('Completed')?.textContent ?? '').toContain('Practice'))
    expect(names(section('To do'))).toBe(0) // mai duplicata
    expect(names(section('Completed'))).toBe(1)
    expect(within(section('Completed')!).getByText('3/3')).toBeTruthy()

    // riapro una abitudine dalla sezione "Completate": la categoria torna in "Da fare"
    const done = section('Completed')!
    fireEvent.click(within(group(done)!).getAllByRole('checkbox')[0])
    await waitFor(() => expect(names(section('To do'))).toBe(1))
    expect(names(section('Completed'))).toBe(0)
    todo = section('To do')!
    expect(within(group(todo)!).getByText('2/3')).toBeTruthy()
  })

  it('completando una abitudine non ultima, la categoria resta in "Da fare" e il tondino resta coerente', () => {
    // timer finti: act() esegue anche gli effetti prima che si leggano le asserzioni
    vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'], now: new Date(2026, 10, 18, 14, 0) })
    render(<App />)
    const todo = section('To do')!
    fireEvent.click(within(todo).getByRole('button', { name: /^Practice/ }))
    // riapro Lettura (completata) e poi la ricompleto: la categoria non cambia sezione
    const lettura = within(group(todo)!).getAllByRole('checkbox')[1]
    fireEvent.click(lettura)
    act(() => vi.advanceTimersByTime(320))
    expect(within(group(section('To do'))!).getByText('1/3')).toBeTruthy()
    expect(within(group(section('To do'))!).getAllByRole('checkbox')[1].getAttribute('aria-checked')).toBe('false')
    expect(names(section('Completed'))).toBe(0)
  })

  it('le attività senza categoria restano in "Da fare"/"Completate" come prima', () => {
    render(<App />)
    expect(within(section('To do')!).getByText('Lavatrice')).toBeTruthy()
    expect(within(section('To do')!).getByText('Aspirapolvere')).toBeTruthy()
  })

  it('un nuovo giorno ha le tre abitudini non completate, senza toccare il giorno precedente', async () => {
    render(<App />)
    fireEvent.click(screen.getByLabelText('Next day')) // 19 novembre
    await waitFor(() => expect(screen.getByRole('heading', { name: 'Tomorrow' })).toBeTruthy())
    const todo = section('To do')!
    fireEvent.click(within(todo).getByRole('button', { name: /^Practice/ }))
    expect(within(group(todo)!).getAllByRole('listitem').map((li) => li.textContent)).toEqual(['Reading', 'Drawing', 'Writing'])
    expect(within(group(todo)!).getAllByRole('checkbox').map((c) => c.getAttribute('aria-checked'))).toEqual(['false', 'false', 'false'])

    // ieri (17 novembre) mostra solo lo storico già salvato, senza abitudini aggiunte
    fireEvent.click(screen.getByLabelText('Previous day')) // oggi
    fireEvent.click(screen.getByLabelText('Previous day')) // ieri
    await waitFor(() => expect(screen.getByRole('heading', { name: 'Yesterday' })).toBeTruthy())
    const stored = JSON.parse(localStorage.getItem('todo:v3')!)
    expect(stored.tasks.filter((t: { date: string }) => t.date === '2026-11-17')).toHaveLength(2)
    expect(stored.tasks.filter((t: { date: string }) => t.date === '2026-11-18')).toHaveLength(5)
    expect(stored.tasks.filter((t: { date: string }) => t.date === '2026-11-19')).toHaveLength(3)
  })

  it('in "Gestisci categorie" Pratica non ha il pulsante elimina', () => {
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: 'Categories' }))
    expect(screen.queryByLabelText('Delete Practice')).toBeNull()
    expect(screen.getByText('permanent')).toBeTruthy()
  })
})
