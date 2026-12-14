import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import App from './App'
import { V2_RAW } from './test/fixtures'
import { createSupplement, setTaken } from './supplements/schedule'
import { saveSupplements, SUPPLEMENTS_KEY } from './supplements/storage'
import { emptySupplements, type SupplementData } from './supplements/types'

// "Oggi" = venerdì 4 dicembre 2026
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 11, 4, 14, 0) })
  localStorage.clear()
  localStorage.setItem('todo:v2', JSON.stringify(V2_RAW))
  window.history.replaceState(null, '')
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.restoreAllMocks()
})

const every = [0, 1, 2, 3, 4, 5, 6]
const add = (d: SupplementData, id: string, name: string, color: string, time: string | null) =>
  createSupplement(d, id, { name, color, time, active: true, weekdays: every, startDate: null, endDate: null }, '2026-12-01', 1)
const seed = () =>
  saveSupplements(add(add(emptySupplements(), 'm', 'Magnesio', '#2563eb', '08:00'), 'z', 'Zinco', '#dc2626', '20:00'))

const stored = (): SupplementData => JSON.parse(localStorage.getItem(SUPPLEMENTS_KEY)!)
const openPage = () => fireEvent.click(screen.getByRole('button', { name: /^Supplements/ }))
const region = (name: string) => screen.getByRole('region', { name })
const check = (root: HTMLElement, name: string) => within(root).getByRole('checkbox', { name: new RegExp(`^${name}`) })
const checked = (el: HTMLElement) => el.getAttribute('aria-checked')
const day = (date: string) => document.querySelector<HTMLButtonElement>(`button[data-date="${date}"]`)!
const marks = (date: string) =>
  [...day(date).querySelectorAll('[data-supplement]')].map((m) => [m.getAttribute('data-supplement'), m.getAttribute('data-status')])
const taskKeys = () => ['todo:v2', 'todo:v3'].map((k) => localStorage.getItem(k))

describe('Supplements Checkpoint nell’app', () => {
  it('la voce in homepage riassume oggi e apre la pagina; indietro torna alle attività', async () => {
    seed()
    render(<App />)
    expect(screen.getByRole('button', { name: 'Supplements, 0 of 2 taken today' })).toBeTruthy()
    openPage()
    expect(screen.getByRole('heading', { level: 1, name: 'Supplements' })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Back to tasks' }))
    await waitFor(() => expect(screen.getByRole('heading', { level: 1, name: 'Today' })).toBeTruthy())
  })

  it('il tasto indietro del sistema (popstate) chiude la pagina', async () => {
    render(<App />)
    openPage()
    act(() => window.history.back())
    await waitFor(() => expect(screen.getByRole('heading', { level: 1, name: 'Today' })).toBeTruthy())
  })

  it('completamento rapido di oggi senza toccare le attività; resta dopo il riavvio', () => {
    seed()
    render(<App />)
    const before = taskKeys()
    openPage()
    expect(checked(check(region('Today'), 'Magnesio'))).toBe('false')
    fireEvent.click(check(region('Today'), 'Magnesio'))
    expect(checked(check(region('Today'), 'Magnesio'))).toBe('true')
    expect(checked(check(region('Today'), 'Zinco'))).toBe('false')
    expect(taskKeys()).toEqual(before)

    cleanup()
    window.history.replaceState(null, '')
    render(<App />)
    expect(screen.getByRole('button', { name: 'Supplements, 1 of 2 taken today' })).toBeTruthy()
  })

  it('la settimana mostra un indicatore separato per integratore, con stato non solo a colore', () => {
    seed()
    render(<App />)
    openPage()
    fireEvent.click(check(region('Today'), 'Zinco'))
    expect(marks('2026-12-04')).toEqual([['m', 'pending'], ['z', 'taken']])
    expect(marks('2026-12-05')).toEqual([['m', 'upcoming'], ['z', 'upcoming']])
    expect(marks('2026-11-30')).toEqual([['m', 'pending'], ['z', 'pending']])
    expect(day('2026-12-04').getAttribute('aria-label')).toMatch(/Magnesio not taken, Zinco taken/)
    const mark = day('2026-12-04').querySelector<HTMLElement>('[data-supplement="z"]')!
    expect(mark.textContent).toContain('Z')
    expect(mark.textContent).toContain('✓')
    expect(mark.style.getPropertyValue('--supp')).toBe('#dc2626')
  })

  it('il mese mostra tutti gli indicatori e si scorre avanti e indietro', () => {
    seed()
    render(<App />)
    openPage()
    fireEvent.click(screen.getByRole('button', { name: 'Month' }))
    expect(screen.getByRole('heading', { name: 'December 2026' })).toBeTruthy()
    expect(marks('2026-12-15')).toEqual([['m', 'upcoming'], ['z', 'upcoming']])
    fireEvent.click(screen.getByRole('button', { name: 'Next period' }))
    expect(screen.getByRole('heading', { name: 'January 2027' })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Previous period' }))
    fireEvent.click(screen.getByRole('button', { name: 'Previous period' }))
    expect(screen.getByRole('heading', { name: 'November 2026' })).toBeTruthy()
  })

  it('un giorno passato si corregge nei due sensi senza toccare gli altri', () => {
    seed()
    render(<App />)
    openPage()
    fireEvent.click(day('2026-12-02'))
    const detail = () => region('Day details')
    fireEvent.click(check(detail(), 'Magnesio'))
    expect(marks('2026-12-02')).toEqual([['m', 'taken'], ['z', 'pending']])
    expect(marks('2026-12-01')).toEqual([['m', 'pending'], ['z', 'pending']])
    expect(marks('2026-12-04')).toEqual([['m', 'pending'], ['z', 'pending']])
    fireEvent.click(check(detail(), 'Magnesio'))
    expect(marks('2026-12-02')).toEqual([['m', 'pending'], ['z', 'pending']])
    expect(stored().records).toMatchObject([{ supplementId: 'm', date: '2026-12-02', status: 'not_taken' }])
  })

  it('l’orario di completamento si legge nell’elenco del giorno, non nel calendario', () => {
    seed()
    render(<App />)
    openPage()
    expect(region('Today').textContent).not.toContain('Marked')
    fireEvent.click(check(region('Today'), 'Magnesio'))
    const rows = within(region('Today')).getAllByRole('listitem')
    expect(rows[0].textContent).toContain('Marked at 14:00')
    expect(rows[1].textContent).not.toContain('Marked')

    // una correzione di un giorno passato dice anche quando è stata fatta
    fireEvent.click(day('2026-12-02'))
    fireEvent.click(check(region('Day details'), 'Zinco'))
    expect(region('Day details').textContent).toContain('Marked on 4 Dec at 14:00')
    expect(region('Calendar').textContent).not.toContain('Marked')

    fireEvent.click(check(region('Day details'), 'Zinco'))
    expect(region('Day details').textContent).not.toContain('Marked')
  })

  it('il futuro è in sola lettura', () => {
    seed()
    render(<App />)
    openPage()
    fireEvent.click(day('2026-12-05'))
    const box = check(region('Day details'), 'Magnesio') as HTMLButtonElement
    expect(box.disabled).toBe(true)
  })

  it('aderenza del periodo per ciascun integratore', () => {
    seed()
    render(<App />)
    openPage()
    fireEvent.click(check(region('Today'), 'Magnesio'))
    const rows = within(screen.getByRole('list', { name: 'Period adherence' })).getAllByRole('listitem')
    expect(rows.map((r) => r.textContent)).toEqual([expect.stringContaining('1 of 5'), expect.stringContaining('0 of 5')])
  })

  it('creazione, modifica, disattivazione, eliminazione e annullamento dalla gestione', () => {
    render(<App />)
    openPage()
    fireEvent.click(screen.getByRole('button', { name: 'Manage' }))
    const sheet = () => screen.getByRole('dialog', { name: 'Manage supplements' })
    fireEvent.click(within(sheet()).getByRole('button', { name: 'New supplement' }))
    fireEvent.change(within(sheet()).getByLabelText('Name'), { target: { value: 'Creatina' } })
    fireEvent.change(within(sheet()).getByLabelText('Time (optional)'), { target: { value: '09:15' } })
    fireEvent.click(within(sheet()).getByRole('button', { name: 'Sunday' })) // tolta
    fireEvent.click(within(sheet()).getByRole('button', { name: 'Save' }))
    expect(stored().supplements[0]).toMatchObject({ name: 'Creatina', schedules: [{ weekdays: [1, 2, 3, 4, 5, 6], time: '09:15' }] })

    fireEvent.click(within(sheet()).getByRole('button', { name: /^Creatina/ }))
    fireEvent.change(within(sheet()).getByLabelText('Name'), { target: { value: 'Creatina monoidrato' } })
    fireEvent.click(within(sheet()).getByRole('checkbox', { name: 'Active' }))
    fireEvent.click(within(sheet()).getByRole('button', { name: 'Save' }))
    expect(within(sheet()).getByRole('button', { name: /inactive/ })).toBeTruthy()
    expect(within(region('Today')).queryAllByRole('checkbox')).toHaveLength(0)

    fireEvent.click(within(sheet()).getByRole('button', { name: /^Creatina/ }))
    fireEvent.click(within(sheet()).getByRole('button', { name: 'Delete' }))
    expect(stored().supplements[0].deletedOn).toBe('2026-12-04')
    expect(within(sheet()).queryByRole('button', { name: /^Creatina/ })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }))
    expect(stored().supplements[0].deletedOn).toBeNull()
  })

  it('mese e homepage riportano la sigla, non solo il colore', () => {
    seed()
    render(<App />)
    expect(screen.getByRole('button', { name: /^Supplements/ }).textContent).toMatch(/M.*Z/)
    openPage()
    fireEvent.click(screen.getByRole('button', { name: 'Month' }))
    expect([...day('2026-12-15').querySelectorAll('[data-supplement]')].map((m) => m.textContent)).toEqual(['M', 'Z'])
  })

  it('una seconda eliminazione ha il suo tempo pieno per "Annulla"', () => {
    vi.useFakeTimers({ now: new Date(2026, 11, 4, 14, 0) })
    seed()
    render(<App />)
    openPage()
    fireEvent.click(screen.getByRole('button', { name: 'Manage' }))
    const remove = (name: RegExp) => {
      const sheet = screen.getByRole('dialog', { name: 'Manage supplements' })
      fireEvent.click(within(sheet).getByRole('button', { name }))
      fireEvent.click(within(sheet).getByRole('button', { name: 'Delete' }))
    }
    remove(/^Magnesio/)
    act(() => {
      vi.advanceTimersByTime(4500)
    })
    remove(/^Zinco/)
    act(() => {
      vi.advanceTimersByTime(1000)
    })
    expect(screen.getByRole('button', { name: 'Undo' })).toBeTruthy()
  })

  it('un doppio tocco su "indietro" torna di un solo passo', async () => {
    render(<App />)
    openPage()
    const back = vi.spyOn(window.history, 'back')
    const button = screen.getByRole('button', { name: 'Back to tasks' })
    fireEvent.click(button)
    fireEvent.click(button)
    expect(back).toHaveBeenCalledTimes(1)
    await waitFor(() => expect(screen.getByRole('heading', { level: 1, name: 'Today' })).toBeTruthy())
  })

  it('porta il focus sul titolo della pagina e delle viste del pannello', () => {
    seed()
    render(<App />)
    openPage()
    expect(document.activeElement?.textContent).toBe('Supplements')
    fireEvent.click(screen.getByRole('button', { name: 'Manage' }))
    expect(document.activeElement?.textContent).toBe('Your supplements')
    fireEvent.click(screen.getByRole('button', { name: 'New supplement' }))
    expect(document.activeElement?.textContent).toBe('New supplement')
  })

  it('i campi data limitano l’anno e gli errori sono annunciati', () => {
    render(<App />)
    openPage()
    fireEvent.click(screen.getByRole('button', { name: 'Manage' }))
    fireEvent.click(screen.getByRole('button', { name: 'New supplement' }))
    expect(screen.getByLabelText('Start (optional)').getAttribute('max')).toBe('9999-12-31')
    expect(screen.getByLabelText('End (optional)').getAttribute('max')).toBe('9999-12-31')
    const live = screen.getByRole('status')
    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Ferro' } })
    fireEvent.change(screen.getByLabelText('Start (optional)'), { target: { value: '2026-12-10' } })
    fireEvent.change(screen.getByLabelText('End (optional)'), { target: { value: '2026-12-09' } })
    expect(live.textContent).toBe('The end date is before the start date.')
  })

  it('spiega perché non si può salvare', () => {
    seed()
    render(<App />)
    openPage()
    fireEvent.click(screen.getByRole('button', { name: 'Manage' }))
    fireEvent.click(screen.getByRole('button', { name: 'New supplement' }))
    const save = screen.getByRole('button', { name: 'Save' }) as HTMLButtonElement
    expect(save.disabled).toBe(true)
    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Ferro' } })
    expect(save.disabled).toBe(false)
    fireEvent.change(screen.getByLabelText('Other colour'), { target: { value: '#2563eb' } })
    expect(save.disabled).toBe(true)
    expect(screen.getByText('Colour already used by another supplement.')).toBeTruthy()
  })

  it('al passaggio di mezzanotte "Oggi" avanza e ieri resta registrato', () => {
    seed()
    render(<App />)
    openPage()
    fireEvent.click(check(region('Today'), 'Magnesio'))
    vi.setSystemTime(new Date(2026, 11, 5, 0, 1))
    act(() => {
      window.dispatchEvent(new Event('focus'))
    })
    expect(checked(check(region('Today'), 'Magnesio'))).toBe('false')
    expect(marks('2026-12-04')[0]).toEqual(['m', 'taken'])
  })

  it('dati illeggibili: avviso, sola lettura e contenuto intatto', () => {
    localStorage.setItem(SUPPLEMENTS_KEY, '{rotto')
    render(<App />)
    openPage()
    expect(screen.getByRole('alert').textContent).toMatch(/read-only/)
    expect((screen.getByRole('button', { name: 'Manage' }) as HTMLButtonElement).disabled).toBe(true)
    expect(localStorage.getItem(SUPPLEMENTS_KEY)).toBe('{rotto')
  })

  it('avvisa se il salvataggio fallisce', () => {
    seed()
    render(<App />)
    openPage()
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('QuotaExceededError')
    })
    fireEvent.click(check(region('Today'), 'Magnesio'))
    expect(screen.getByRole('alert').textContent).toMatch(/wasn’t saved/i)
    expect(checked(check(region('Today'), 'Magnesio'))).toBe('true')
  })

  it('si aggiorna se un’altra finestra cambia i dati', () => {
    render(<App />)
    seed()
    act(() => {
      window.dispatchEvent(new StorageEvent('storage', { key: SUPPLEMENTS_KEY }))
    })
    expect(screen.getByRole('button', { name: 'Supplements, 0 of 2 taken today' })).toBeTruthy()
  })

  it('un integratore aggiunto oggi compare retroattivamente in settimana, mese, dettaglio e riepiloghi senza toccare gli altri dati', () => {
    // Dati preesistenti sul dispositivo con assunzioni già registrate
    let initial = add(add(emptySupplements(), 'm', 'Magnesio', '#2563eb', '08:00'), 'z', 'Zinco', '#dc2626', '20:00')
    initial = setTaken(initial, 'm', '2026-12-03', true, '2026-12-04', 100)
    initial = setTaken(initial, 'z', '2026-11-25', true, '2026-12-04', 200)
    saveSupplements(initial)

    render(<App />)
    openPage()

    // Aggiungo un nuovo integratore oggi (2026-12-04) senza data di inizio
    fireEvent.click(screen.getByRole('button', { name: 'Manage' }))
    const sheet = () => screen.getByRole('dialog', { name: 'Manage supplements' })
    fireEvent.click(within(sheet()).getByRole('button', { name: 'New supplement' }))
    fireEvent.change(within(sheet()).getByLabelText('Name'), { target: { value: 'Vitamina D' } })
    fireEvent.change(within(sheet()).getByLabelText('Time (optional)'), { target: { value: '12:00' } })
    fireEvent.click(within(sheet()).getByRole('button', { name: 'Save' }))
    fireEvent.click(within(sheet()).getByRole('button', { name: 'Done' }))

    const vitId = stored().supplements.find((s) => s.name === 'Vitamina D')!.id

    // Nessuna registrazione generata automaticamente; le registrazioni preesistenti sono intatte
    expect(stored().records).toEqual(initial.records)

    // Calendario settimanale: visibile ieri e nei giorni precedenti della settimana come "non preso", futuro "in programma"
    expect(marks('2026-12-03')).toEqual([
      ['m', 'taken'],
      [vitId, 'pending'],
      ['z', 'pending'],
    ])
    expect(marks('2026-11-30')).toEqual([
      ['m', 'pending'],
      [vitId, 'pending'],
      ['z', 'pending'],
    ])
    expect(marks('2026-12-05')).toEqual([
      ['m', 'upcoming'],
      [vitId, 'upcoming'],
      ['z', 'upcoming'],
    ])
    expect(day('2026-12-03').getAttribute('aria-label')).toContain('Vitamina D not taken')

    // Riepilogo settimanale coerente (5 giorni dal 30 nov al 4 dic inclusi)
    const weekRows = () =>
      within(screen.getByRole('list', { name: 'Period adherence' }))
        .getAllByRole('listitem')
        .map((r) => r.textContent)
    expect(weekRows()).toEqual([
      expect.stringContaining('1 of 5 taken'),
      expect.stringContaining('0 of 5 taken'),
      expect.stringContaining('0 of 5 taken'),
    ])

    // Dettaglio giornaliero di un giorno passato: compare "Non preso" ed è modificabile manualmente in "Preso"
    fireEvent.click(day('2026-12-03'))
    const detail = () => region('Day details')
    expect(checked(check(detail(), 'Vitamina D'))).toBe('false')
    expect(detail().textContent).toContain('Not taken')
    fireEvent.click(check(detail(), 'Vitamina D'))
    expect(checked(check(detail(), 'Vitamina D'))).toBe('true')
    expect(marks('2026-12-03')).toEqual([
      ['m', 'taken'],
      [vitId, 'taken'],
      ['z', 'pending'],
    ])
    expect(weekRows()).toEqual([
      expect.stringContaining('1 of 5 taken'),
      expect.stringContaining('0 of 5 taken'),
      expect.stringContaining('1 of 5 taken'),
    ])

    // Il giorno futuro resta "In programma" e disattivato
    fireEvent.click(day('2026-12-05'))
    expect((check(detail(), 'Vitamina D') as HTMLButtonElement).disabled).toBe(true)
    expect(detail().textContent).toContain('Scheduled')

    // Calendario settimanale su settimana precedente: presente retroattivamente
    fireEvent.click(screen.getByRole('button', { name: 'Previous period' }))
    expect(marks('2026-11-25')).toEqual([
      ['m', 'pending'],
      [vitId, 'pending'],
      ['z', 'taken'],
    ])

    // Calendario mensile: presente nel mese corrente e nei mesi passati con riepiloghi coerenti
    fireEvent.click(screen.getByRole('button', { name: 'Go to today' }))
    fireEvent.click(screen.getByRole('button', { name: 'Month' }))
    expect(screen.getByRole('heading', { name: 'December 2026' })).toBeTruthy()
    expect(marks('2026-12-01')).toEqual([
      ['m', 'pending'],
      [vitId, 'pending'],
      ['z', 'pending'],
    ])
    expect(marks('2026-12-03')).toEqual([
      ['m', 'taken'],
      [vitId, 'taken'],
      ['z', 'pending'],
    ])
    expect(marks('2026-12-15')).toEqual([
      ['m', 'upcoming'],
      [vitId, 'upcoming'],
      ['z', 'upcoming'],
    ])
    // Dicembre 2026 fino al 4 dic = 4 giorni
    expect(weekRows()).toEqual([
      expect.stringContaining('1 of 4 taken'),
      expect.stringContaining('0 of 4 taken'),
      expect.stringContaining('1 of 4 taken'),
    ])

    // Mese precedente (Novembre 2026: 30 giorni)
    fireEvent.click(screen.getByRole('button', { name: 'Previous period' }))
    expect(screen.getByRole('heading', { name: 'November 2026' })).toBeTruthy()
    expect(marks('2026-11-10')).toEqual([
      ['m', 'pending'],
      [vitId, 'pending'],
      ['z', 'pending'],
    ])
    expect(marks('2026-11-25')).toEqual([
      ['m', 'pending'],
      [vitId, 'pending'],
      ['z', 'taken'],
    ])
    expect(weekRows()).toEqual([
      expect.stringContaining('0 of 30 taken'),
      expect.stringContaining('1 of 30 taken'),
      expect.stringContaining('0 of 30 taken'),
    ])

    // Registrazione manuale nel mese passato e verifica assenza duplicati + integrità dati preesistenti
    fireEvent.click(day('2026-11-10'))
    fireEvent.click(check(detail(), 'Vitamina D'))
    expect(weekRows()).toEqual([
      expect.stringContaining('0 of 30 taken'),
      expect.stringContaining('1 of 30 taken'),
      expect.stringContaining('1 of 30 taken'),
    ])
    const saved = stored()
    expect(saved.records.filter((r) => r.supplementId === 'm')).toEqual(initial.records.filter((r) => r.supplementId === 'm'))
    expect(saved.records.filter((r) => r.supplementId === 'z')).toEqual(initial.records.filter((r) => r.supplementId === 'z'))
    expect(saved.records.filter((r) => r.supplementId === vitId)).toHaveLength(2)

    // Riavvio dell'app: tutti i dati salvati (vecchi e nuovi) restano integri
    cleanup()
    window.history.replaceState(null, '')
    render(<App />)
    openPage()
    expect(marks('2026-12-03')).toEqual([
      ['m', 'taken'],
      [vitId, 'taken'],
      ['z', 'pending'],
    ])
  })
})
