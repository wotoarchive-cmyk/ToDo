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
const openPage = () => click(/^Supplements/)
const restart = () => {
  cleanup()
  window.history.replaceState(null, '')
  render(<App />)
}
/** L'elenco in alto: "Today" per la giornata corrente, altrimenti il dettaglio del giorno scelto */
const list = (name: 'Today' | 'Day details' = 'Day details') => screen.getByRole('region', { name })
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
  within(screen.getByRole('list', { name: 'Period adherence' }))
    .getAllByRole('listitem')
    .map((r) => r.querySelector('.supp-item-meta')!.textContent)

describe('integratori: registrazione retroattiva', () => {
  it('da Oggi la pagina si apre su oggi, con il giorno selezionato nel calendario', () => {
    seed()
    render(<App />)
    openPage()
    expect(title(list('Today'))).toBe('Today 2')
    expect(checks(list('Today'))).toEqual(['false', 'true'])
    expect(pressed()).toEqual(['2026-12-16'])
    expect(screen.queryByRole('button', { name: 'Back to Today' })).toBeNull()
    expect(screen.queryByRole('region', { name: 'Day details' })).toBeNull()
  })

  it('da Ieri la voce in homepage e la pagina riguardano ieri', () => {
    seed()
    render(<App />)
    click('Previous day')
    click('Supplements, 0 of 2 taken yesterday')
    expect(title(list())).toBe('Yesterday 2')
    expect(checks(list())).toEqual(['false', 'false'])
    expect(pressed()).toEqual(['2026-12-15'])
    expect(day('2026-12-16').getAttribute('aria-current')).toBe('date')
    expect(screen.queryByRole('region', { name: 'Today' })).toBeNull()
  })

  it('il giorno scelto nel calendario sostituisce l’elenco in alto, che viene portato in vista', () => {
    seed()
    const scroll = vi.fn()
    HTMLElement.prototype.scrollIntoView = scroll
    try {
      render(<App />)
      openPage()
      fireEvent.click(day('2026-12-14'))
      expect(title(list())).toBe('Monday 14 December 2')
      expect(checks(list())).toEqual(['true', 'false'])
      expect(screen.getAllByRole('checkbox')).toHaveLength(2)
      expect(scroll).toHaveBeenCalledWith({ block: 'nearest' })

      // un secondo tocco sullo stesso giorno non lo deseleziona
      fireEvent.click(day('2026-12-14'))
      expect(pressed()).toEqual(['2026-12-14'])

      fireEvent.click(day('2026-12-15'))
      expect(checks(list())).toEqual(['false', 'false'])
      fireEvent.click(day('2026-12-16'))
      expect(checks(list('Today'))).toEqual(['false', 'true'])
    } finally {
      delete (HTMLElement.prototype as Partial<HTMLElement>).scrollIntoView
    }
  })

  it('registra e annulla ieri, aggiornando solo quella data; resta dopo il riavvio', () => {
    const before = seed()
    render(<App />)
    click('Previous day')
    openPage()
    expect(adherence()).toEqual(['1 of 3 taken', '1 of 3 taken'])

    fireEvent.click(box(list(), 'Creatina'))
    expect(checks(list())).toEqual(['true', 'false'])
    expect(list().textContent).toContain('Marked on 16 Dec at 10:00')
    expect(marks('2026-12-15')).toEqual(['taken', 'pending'])
    expect(marks('2026-12-14')).toEqual(['taken', 'pending'])
    expect(marks('2026-12-16')).toEqual(['pending', 'taken'])
    expect(adherence()).toEqual(['2 of 3 taken', '1 of 3 taken'])
    // le registrazioni e i programmi preesistenti restano identici
    expect(stored().supplements).toEqual(before.supplements)
    expect(stored().records.slice(0, 2)).toEqual(before.records)
    expect(stored().records.slice(2)).toMatchObject([{ supplementId: 'c', date: '2026-12-15', status: 'taken' }])

    restart()
    click('Previous day')
    click('Supplements, 1 of 2 taken yesterday')
    expect(checks(list())).toEqual(['true', 'false'])

    fireEvent.click(box(list(), 'Creatina'))
    expect(checks(list())).toEqual(['false', 'false'])
    expect(adherence()).toEqual(['1 of 3 taken', '1 of 3 taken'])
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
    click('Month')
    fireEvent.click(day('2026-12-02'))
    click('Back to Today')
    expect(raw()).toBe(saved)
  })

  it('dal mese si sceglie un giorno di un mese precedente, e la settimana lo mostra', () => {
    seed()
    render(<App />)
    openPage()
    click('Month')
    click('Previous period')
    fireEvent.click(day('2026-11-10'))
    expect(title(list())).toBe('Tuesday 10 November 2')
    fireEvent.click(box(list(), 'Zinco'))
    expect(marks('2026-11-10')).toEqual(['pending', 'taken'])
    expect(adherence()).toEqual(['0 of 30 taken', '1 of 30 taken'])

    click('Week')
    expect(screen.getByRole('heading', { name: '9 Nov – 15 Nov 2026' })).toBeTruthy()
    expect(pressed()).toEqual(['2026-11-10'])
    click('Previous period')
    // sfogliare un altro periodo non cambia il giorno selezionato
    expect(title(list())).toBe('Tuesday 10 November 2')
  })

  it('aperta da un giorno di un’altra settimana, il calendario mostra quella settimana', () => {
    seed()
    render(<App />)
    fireEvent.change(screen.getByLabelText('Choose a date'), { target: { value: '2026-12-02' } })
    openPage()
    expect(screen.getByRole('heading', { name: '30 Nov – 6 Dec 2026' })).toBeTruthy()
    expect(pressed()).toEqual(['2026-12-02'])
  })

  it('"Back to Today" e "Go to today" riportano selezione e calendario a oggi', () => {
    seed()
    render(<App />)
    click('Previous day')
    openPage()
    click('Back to Today')
    expect(checks(list('Today'))).toEqual(['false', 'true'])
    expect(pressed()).toEqual(['2026-12-16'])

    fireEvent.click(day('2026-12-14'))
    click('Previous period')
    click('Go to today')
    expect(title(list('Today'))).toBe('Today 2')
    expect(screen.getByRole('heading', { name: '14 Dec – 20 Dec 2026' })).toBeTruthy()
  })

  it('un giorno futuro resta in programma e non registrabile', () => {
    seed()
    const saved = raw()
    render(<App />)
    click('Next day')
    click('Supplements, 0 of 2 taken tomorrow')
    expect(title(list())).toBe('Thursday 17 December 2')
    expect(box(list(), 'Creatina').disabled).toBe(true)
    expect(list().textContent).toContain('Scheduled')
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
    expect(title(list())).toBe('Tuesday 15 December 2')
    click('Back to Today')
    expect(pressed()).toEqual(['2026-12-17'])
  })
})
