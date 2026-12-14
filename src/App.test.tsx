import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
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
  root ? within(root).queryAllByText(/^Pratica$/).length : 0

describe('schermata con i dati reali (Pratica già esistente)', () => {
  it('mostra Pratica una sola volta, in "Da fare", con le 3 abitudini e senza duplicati', async () => {
    render(<App />)
    const todo = section('Da fare')!
    // la categoria era compressa nei dati reali: la si apre per vedere i figli
    expect(names(todo)).toBe(1)
    expect(section('Completate')?.textContent ?? '').not.toContain('Pratica')

    fireEvent.click(within(todo).getByRole('button', { name: /^Pratica/ }))
    const g = group(todo)!
    expect(within(g).getAllByRole('listitem').map((li) => li.textContent)).toEqual(['Disegno', 'Lettura', 'Scrittura']) // adottate, nessun duplicato
    expect(within(g).getByText('2/3')).toBeTruthy()

    // stati di completamento conservati: Disegno e Lettura completate, Scrittura no
    const checks = within(g).getAllByRole('checkbox')
    expect(checks.map((c) => c.getAttribute('aria-checked'))).toEqual(['true', 'true', 'false'])
  })

  it('le abitudini non sono modificabili (nessun pulsante di modifica sul testo)', () => {
    render(<App />)
    const todo = section('Da fare')!
    fireEvent.click(within(todo).getByRole('button', { name: /^Pratica/ }))
    expect(within(todo).getByText('Scrittura').tagName).toBe('SPAN')
    expect(screen.queryByRole('button', { name: 'Scrittura' })).toBeNull()
  })

  it('completando l\'ultima abitudine l\'intera categoria passa in "Completate" e torna in "Da fare" se riaperta', async () => {
    render(<App />)
    let todo = section('Da fare')!
    fireEvent.click(within(todo).getByRole('button', { name: /^Pratica/ }))
    fireEvent.click(within(group(todo)!).getAllByRole('checkbox')[2]) // Scrittura

    await waitFor(() => expect(section('Completate')?.textContent ?? '').toContain('Pratica'))
    expect(names(section('Da fare'))).toBe(0) // mai duplicata
    expect(names(section('Completate'))).toBe(1)
    expect(within(section('Completate')!).getByText('3/3')).toBeTruthy()

    // riapro una abitudine dalla sezione "Completate": la categoria torna in "Da fare"
    const done = section('Completate')!
    fireEvent.click(within(group(done)!).getAllByRole('checkbox')[0])
    await waitFor(() => expect(names(section('Da fare'))).toBe(1))
    expect(names(section('Completate'))).toBe(0)
    todo = section('Da fare')!
    expect(within(group(todo)!).getByText('2/3')).toBeTruthy()
  })

  it('completando una abitudine non ultima, la categoria resta in "Da fare" e il tondino resta coerente', async () => {
    render(<App />)
    const todo = section('Da fare')!
    fireEvent.click(within(todo).getByRole('button', { name: /^Pratica/ }))
    // riapro Lettura (completata) e poi la ricompleto: la categoria non cambia sezione
    const lettura = within(group(todo)!).getAllByRole('checkbox')[1]
    fireEvent.click(lettura)
    await waitFor(() => expect(within(group(section('Da fare'))!).getByText('1/3')).toBeTruthy())
    expect(within(group(section('Da fare'))!).getAllByRole('checkbox')[1].getAttribute('aria-checked')).toBe('false')
    expect(names(section('Completate'))).toBe(0)
  })

  it('le attività senza categoria restano in "Da fare"/"Completate" come prima', () => {
    render(<App />)
    expect(within(section('Da fare')!).getByText('Lavatrice')).toBeTruthy()
    expect(within(section('Da fare')!).getByText('Aspirapolvere')).toBeTruthy()
  })

  it('un nuovo giorno ha le tre abitudini non completate, senza toccare il giorno precedente', async () => {
    render(<App />)
    fireEvent.click(screen.getByLabelText('Giorno successivo')) // 19 novembre
    await waitFor(() => expect(screen.getByRole('heading', { name: 'Domani' })).toBeTruthy())
    const todo = section('Da fare')!
    fireEvent.click(within(todo).getByRole('button', { name: /^Pratica/ }))
    expect(within(group(todo)!).getAllByRole('listitem').map((li) => li.textContent)).toEqual(['Lettura', 'Disegno', 'Scrittura'])
    expect(within(group(todo)!).getAllByRole('checkbox').map((c) => c.getAttribute('aria-checked'))).toEqual(['false', 'false', 'false'])

    // ieri (17 novembre) mostra solo lo storico già salvato, senza abitudini aggiunte
    fireEvent.click(screen.getByLabelText('Giorno precedente')) // oggi
    fireEvent.click(screen.getByLabelText('Giorno precedente')) // ieri
    await waitFor(() => expect(screen.getByRole('heading', { name: 'Ieri' })).toBeTruthy())
    const stored = JSON.parse(localStorage.getItem('todo:v3')!)
    expect(stored.tasks.filter((t: { date: string }) => t.date === '2026-11-17')).toHaveLength(2)
    expect(stored.tasks.filter((t: { date: string }) => t.date === '2026-11-18')).toHaveLength(5)
    expect(stored.tasks.filter((t: { date: string }) => t.date === '2026-11-19')).toHaveLength(3)
  })

  it('in "Gestisci categorie" Pratica non ha il pulsante elimina', () => {
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: 'Categorie' }))
    expect(screen.queryByLabelText('Elimina Pratica')).toBeNull()
    expect(screen.getByText('permanente')).toBeTruthy()
  })
})
