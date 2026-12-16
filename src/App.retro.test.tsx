import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import App from './App'
import { createSupplement, setTaken } from './supplements/schedule'
import { saveSupplements, SUPPLEMENTS_KEY } from './supplements/storage'
import { emptySupplements, type SupplementData } from './supplements/types'

// "Oggi" = mercoledì 16 dicembre 2026, come nella segnalazione
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 11, 16, 10, 0) })
  localStorage.clear()
  window.history.replaceState(null, '')
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

const every = [0, 1, 2, 3, 4, 5, 6]
const add = (d: SupplementData, id: string, name: string, color: string) =>
  createSupplement(
    d,
    id,
    { name, color, time: null, active: true, weekdays: every, startDate: null, endDate: null },
    '2026-12-14',
    id.charCodeAt(0),
  )
/** Due integratori e due registrazioni preesistenti: creatina il 14, zinco oggi */
function seed(): SupplementData {
  let data = add(add(emptySupplements(), 'c', 'Creatina', '#2563eb'), 'z', 'Zinco', '#dc2626')
  data = setTaken(data, 'c', '2026-12-14', true, '2026-12-16', 100)
  data = setTaken(data, 'z', '2026-12-16', true, '2026-12-16', 200)
  saveSupplements(data)
  return data
}

const raw = () => localStorage.getItem(SUPPLEMENTS_KEY)
const stored = (): SupplementData => JSON.parse(raw()!)
const click = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }))
const openPage = () => click(/^Supplementi/)
const restart = () => {
  cleanup()
  window.history.replaceState(null, '')
  render(<App />)
}
/** L'elenco in alto: "Oggi" per la giornata corrente, altrimenti il dettaglio del giorno scelto */
const list = (name: 'Oggi' | 'Dettaglio del giorno' = 'Dettaglio del giorno') => screen.getByRole('region', { name })
const title = (root: HTMLElement) => within(root).getByRole('heading', { level: 2 }).textContent
const box = (root: HTMLElement, name: string) =>
  within(root).getByRole('checkbox', { name: new RegExp(`^${name}`) }) as HTMLButtonElement
const checks = (root: HTMLElement) => [box(root, 'Creatina'), box(root, 'Zinco')].map((b) => b.getAttribute('aria-checked'))
const day = (date: string) => document.querySelector<HTMLButtonElement>(`button[data-date="${date}"]`)!
const pressed = () =>
  [...document.querySelectorAll('button[data-date][aria-pressed="true"]')].map((b) => b.getAttribute('data-date'))
const marks = (date: string) =>
  [...day(date).querySelectorAll('[data-supplement]')].map((m) => m.getAttribute('data-status'))
const adherence = () =>
  within(screen.getByRole('list', { name: 'Aderenza del periodo' }))
    .getAllByRole('listitem')
    .map((r) => r.querySelector('.supp-item-meta')!.textContent)

describe('integratori: registrazione retroattiva', () => {
  it('da Oggi la pagina si apre su oggi, con il giorno selezionato nel calendario', () => {
    seed()
    render(<App />)
    openPage()
    expect(title(list('Oggi'))).toBe('Oggi 2')
    expect(checks(list('Oggi'))).toEqual(['false', 'true'])
    expect(pressed()).toEqual(['2026-12-16'])
    expect(screen.queryByRole('button', { name: 'Torna a Oggi' })).toBeNull()
    expect(screen.queryByRole('region', { name: 'Dettaglio del giorno' })).toBeNull()
  })

  it('da Ieri la voce in homepage e la pagina riguardano ieri', () => {
    seed()
    render(<App />)
    click('Giorno precedente')
    click('Supplementi, 0 di 2 presi ieri')
    expect(title(list())).toBe('Ieri 2')
    expect(checks(list())).toEqual(['false', 'false'])
    expect(pressed()).toEqual(['2026-12-15'])
    expect(day('2026-12-16').getAttribute('aria-current')).toBe('date')
    expect(screen.queryByRole('region', { name: 'Oggi' })).toBeNull()
  })

  it('il giorno scelto nel calendario sostituisce l’elenco in alto, che viene portato in vista', () => {
    seed()
    const scroll = vi.fn()
    HTMLElement.prototype.scrollIntoView = scroll
    try {
      render(<App />)
      openPage()
      fireEvent.click(day('2026-12-14'))
      expect(title(list())).toBe('Lunedì 14 dicembre 2')
      expect(checks(list())).toEqual(['true', 'false'])
      expect(screen.getAllByRole('checkbox')).toHaveLength(2)
      expect(scroll).toHaveBeenCalledWith({ block: 'nearest' })

      // un secondo tocco sullo stesso giorno non lo deseleziona
      fireEvent.click(day('2026-12-14'))
      expect(pressed()).toEqual(['2026-12-14'])

      fireEvent.click(day('2026-12-15'))
      expect(checks(list())).toEqual(['false', 'false'])
      fireEvent.click(day('2026-12-16'))
      expect(checks(list('Oggi'))).toEqual(['false', 'true'])
    } finally {
      delete (HTMLElement.prototype as Partial<HTMLElement>).scrollIntoView
    }
  })

  it('registra e annulla ieri, aggiornando solo quella data; resta dopo il riavvio', () => {
    const before = seed()
    render(<App />)
    click('Giorno precedente')
    openPage()
    expect(adherence()).toEqual(['1 di 3 presi', '1 di 3 presi'])

    fireEvent.click(box(list(), 'Creatina'))
    expect(checks(list())).toEqual(['true', 'false'])
    expect(list().textContent).toContain('Segnato il 16 dic alle 10:00')
    expect(marks('2026-12-15')).toEqual(['taken', 'pending'])
    expect(marks('2026-12-14')).toEqual(['taken', 'pending'])
    expect(marks('2026-12-16')).toEqual(['pending', 'taken'])
    expect(adherence()).toEqual(['2 di 3 presi', '1 di 3 presi'])
    // le registrazioni e i programmi preesistenti restano identici
    expect(stored().supplements).toEqual(before.supplements)
    expect(stored().records.slice(0, 2)).toEqual(before.records)
    expect(stored().records.slice(2)).toMatchObject([{ supplementId: 'c', date: '2026-12-15', status: 'taken' }])

    restart()
    click('Giorno precedente')
    click('Supplementi, 1 di 2 presi ieri')
    expect(checks(list())).toEqual(['true', 'false'])

    fireEvent.click(box(list(), 'Creatina'))
    expect(checks(list())).toEqual(['false', 'false'])
    expect(adherence()).toEqual(['1 di 3 presi', '1 di 3 presi'])
    restart()
    openPage()
    fireEvent.click(day('2026-12-15'))
    expect(checks(list())).toEqual(['false', 'false'])
    expect(stored().records.slice(0, 2)).toEqual(before.records)
  })

  it('consultare i giorni non scrive nulla', () => {
    seed()
    const saved = raw()
    render(<App />)
    openPage()
    for (const date of ['2026-12-14', '2026-12-15', '2026-12-18']) fireEvent.click(day(date))
    click('Mese')
    fireEvent.click(day('2026-12-02'))
    click('Torna a Oggi')
    expect(raw()).toBe(saved)
  })

  it('dal mese si sceglie un giorno di un mese precedente, e la settimana lo mostra', () => {
    seed()
    render(<App />)
    openPage()
    click('Mese')
    click('Periodo precedente')
    fireEvent.click(day('2026-11-10'))
    expect(title(list())).toBe('Martedì 10 novembre 2')
    fireEvent.click(box(list(), 'Zinco'))
    expect(marks('2026-11-10')).toEqual(['pending', 'taken'])
    expect(adherence()).toEqual(['0 di 30 presi', '1 di 30 presi'])

    click('Settimana')
    expect(screen.getByRole('heading', { name: '9 nov – 15 nov 2026' })).toBeTruthy()
    expect(pressed()).toEqual(['2026-11-10'])
    click('Periodo precedente')
    // sfogliare un altro periodo non cambia il giorno selezionato
    expect(title(list())).toBe('Martedì 10 novembre 2')
  })

  it('aperta da un giorno di un’altra settimana, il calendario mostra quella settimana', () => {
    seed()
    render(<App />)
    fireEvent.change(screen.getByLabelText('Scegli una data'), { target: { value: '2026-12-02' } })
    openPage()
    expect(screen.getByRole('heading', { name: '30 nov – 6 dic 2026' })).toBeTruthy()
    expect(pressed()).toEqual(['2026-12-02'])
  })

  it('"Torna a Oggi" e "Vai a oggi" riportano selezione e calendario a oggi', () => {
    seed()
    render(<App />)
    click('Giorno precedente')
    openPage()
    click('Torna a Oggi')
    expect(checks(list('Oggi'))).toEqual(['false', 'true'])
    expect(pressed()).toEqual(['2026-12-16'])

    fireEvent.click(day('2026-12-14'))
    click('Periodo precedente')
    click('Vai a oggi')
    expect(title(list('Oggi'))).toBe('Oggi 2')
    expect(screen.getByRole('heading', { name: '14 dic – 20 dic 2026' })).toBeTruthy()
  })

  it('un giorno futuro resta in programma e non registrabile', () => {
    seed()
    const saved = raw()
    render(<App />)
    click('Giorno successivo')
    click('Supplementi, 0 di 2 presi domani')
    expect(title(list())).toBe('Giovedì 17 dicembre 2')
    expect(box(list(), 'Creatina').disabled).toBe(true)
    expect(list().textContent).toContain('In programma')
    fireEvent.click(box(list(), 'Creatina'))
    expect(raw()).toBe(saved)
  })

  it('a mezzanotte un giorno scelto resta quello, oggi avanza', () => {
    seed()
    render(<App />)
    openPage()
    fireEvent.click(day('2026-12-15'))
    vi.setSystemTime(new Date(2026, 11, 17, 0, 1))
    act(() => {
      window.dispatchEvent(new Event('focus'))
    })
    expect(title(list())).toBe('Martedì 15 dicembre 2')
    click('Torna a Oggi')
    expect(pressed()).toEqual(['2026-12-17'])
  })
})
