import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import App from './App'
import indexHtml from '../index.html?raw'
import { cat, mk } from './test/fixtures'
import { createSupplement, setTaken } from './supplements/schedule'
import { saveSupplements, SUPPLEMENTS_KEY } from './supplements/storage'
import { emptySupplements } from './supplements/types'

// Walks every screen and checks that no Italian word is left in text or accessibility labels.
// The sample data is English, so anything Italian comes from the app itself.
const ITALIAN = new Set(
  `oggi ieri domani giorno giorni attività categoria categorie nuova nuovo modifica elimina eliminata eliminato
   annulla salva aggiungi fine indietro gestisci gestione chiudi supplemento supplementi aspetto tema scuro chiaro
   grana carta trama sfondo completata completate completati fare recuperare pratica lettura disegno scrittura preso
   presi programma fuori settimana mese nome colore orario inizio attivo nessuna nessun nessuno di dai del della il
   lo la gli le per con non tocca scegli cosa devi segna segnato alle ore tuoi vai torna periodo aderenza permanente
   niente precedente successivo avanzamento calendario dettaglio altro facoltativo facoltativa configura creata
   lunedì martedì mercoledì giovedì venerdì sabato domenica lun mer gio ven sab dom gennaio febbraio marzo aprile
   maggio giugno luglio agosto settembre ottobre novembre dicembre gen mag giu lug ago ott dic blu rosso verde
   ambra viola ciano rosa marrone grigio attenzione dati salvati sezione`.split(/\s+/),
)

const italianOnScreen = () => {
  const texts: string[] = []
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
  while (walker.nextNode()) texts.push(walker.currentNode.textContent ?? '')
  document.body.querySelectorAll('[aria-label], [placeholder], [title]').forEach((el) => {
    for (const a of ['aria-label', 'placeholder', 'title']) texts.push(el.getAttribute(a) ?? '')
  })
  return texts.filter((t) => (t.toLowerCase().match(/\p{L}+/gu) ?? []).some((w) => ITALIAN.has(w)))
}

const click = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }))

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 8, 30, 14, 0) }) // Wednesday 30 September
  localStorage.clear()
  window.history.replaceState(null, '')
  localStorage.setItem(
    'todo:v3',
    JSON.stringify({
      v: 3,
      categories: [cat('c1', 'Work')],
      tasks: [
        mk({ id: 't1', title: 'Call Sam', date: '2026-09-30', categoryId: 'c1' }),
        mk({ id: 't2', title: 'Buy milk', date: '2026-09-30', completed: true }),
        mk({ id: 'y1', title: 'Pay bills', date: '2026-09-29' }),
        mk({ id: 'o1', title: 'Dentist', date: '2025-12-31' }),
      ],
    }),
  )
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

const seedSupplements = () => {
  const rule = { active: true, weekdays: [1, 2, 3, 4, 5], time: '08:00', startDate: null, endDate: null }
  const data = createSupplement(emptySupplements(), 's', { name: 'Zinc', color: '#2563eb', ...rule }, '2026-09-01', 1)
  saveSupplements(setTaken(data, 's', '2026-09-29', true, '2026-09-30', new Date(2026, 8, 30, 9, 5).getTime()))
}

describe('English interface', () => {
  it('declares British English before the app loads', () => {
    expect(indexHtml).toContain('<html lang="en-GB"')
  })

  it('has no Italian on the task screen and its panels', () => {
    render(<App />)
    click(/^Catch up/)
    expect(italianOnScreen()).toEqual([])
    click('New task')
    fireEvent.change(screen.getByRole('combobox'), { target: { value: '__new__' } })
    expect(italianOnScreen()).toEqual([])
    click('Call Sam')
    expect(italianOnScreen()).toEqual([])
    click('Delete')
    expect(screen.getByText('Task deleted')).toBeTruthy()
    expect(italianOnScreen()).toEqual([])
    click('Categories')
    expect(italianOnScreen()).toEqual([])
    click('Delete Work')
    expect(screen.getByText('Category deleted')).toBeTruthy()
    click('Appearance')
    expect(italianOnScreen()).toEqual([])
  })

  it('has no Italian on the empty screens', () => {
    localStorage.clear()
    render(<App />)
    click('Categories')
    expect(italianOnScreen()).toEqual([])
    click(/^Supplements, set up/)
    expect(italianOnScreen()).toEqual([])
    click('Manage')
    expect(italianOnScreen()).toEqual([])
  })

  it('has no Italian on the supplements page, calendar, manager and form', () => {
    seedSupplements()
    render(<App />)
    click(/^Supplements/)
    fireEvent.click(document.querySelector('button[data-date="2026-09-29"]')!)
    expect(screen.getByRole('heading', { name: /^28 Sept? – 4 Oct 2026$/ })).toBeTruthy()
    expect(italianOnScreen()).toEqual([])
    click('Month')
    expect(italianOnScreen()).toEqual([])
    click('Manage')
    expect(screen.getByRole('button', { name: 'Zinc, Mon, Tue, Wed, Thu, Fri · 08:00' })).toBeTruthy()
    expect(italianOnScreen()).toEqual([])
    click(/^Zinc,/)
    expect(italianOnScreen()).toEqual([])
    click('Delete')
    expect(screen.getByText('Supplement deleted')).toBeTruthy()
    expect(italianOnScreen()).toEqual([])
  })

  it('has no Italian in the supplement data warning', () => {
    localStorage.setItem(SUPPLEMENTS_KEY, '{broken')
    render(<App />)
    click(/^Supplements/)
    expect(italianOnScreen()).toEqual([])
  })
})
