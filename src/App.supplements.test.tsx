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
const openPage = () => fireEvent.click(screen.getByRole('button', { name: /^Supplementi/ }))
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
    expect(screen.getByRole('button', { name: 'Supplementi, 0 di 2 presi oggi' })).toBeTruthy()
    openPage()
    expect(screen.getByRole('heading', { level: 1, name: 'Supplementi' })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Torna alle attività' }))
    await waitFor(() => expect(screen.getByRole('heading', { level: 1, name: 'Oggi' })).toBeTruthy())
  })

  it('il tasto indietro del sistema (popstate) chiude la pagina', async () => {
    render(<App />)
    openPage()
    act(() => window.history.back())
    await waitFor(() => expect(screen.getByRole('heading', { level: 1, name: 'Oggi' })).toBeTruthy())
  })

  it('completamento rapido di oggi senza toccare le attività; resta dopo il riavvio', () => {
    seed()
    render(<App />)
    const before = taskKeys()
    openPage()
    expect(checked(check(region('Oggi'), 'Magnesio'))).toBe('false')
    fireEvent.click(check(region('Oggi'), 'Magnesio'))
    expect(checked(check(region('Oggi'), 'Magnesio'))).toBe('true')
    expect(checked(check(region('Oggi'), 'Zinco'))).toBe('false')
    expect(taskKeys()).toEqual(before)

    cleanup()
    window.history.replaceState(null, '')
    render(<App />)
    expect(screen.getByRole('button', { name: 'Supplementi, 1 di 2 presi oggi' })).toBeTruthy()
  })

  it('la settimana mostra un indicatore separato per integratore, con stato non solo a colore', () => {
    seed()
    render(<App />)
    openPage()
    fireEvent.click(check(region('Oggi'), 'Zinco'))
    expect(marks('2026-12-04')).toEqual([['m', 'pending'], ['z', 'taken']])
    expect(marks('2026-12-05')).toEqual([['m', 'upcoming'], ['z', 'upcoming']])
    expect(marks('2026-11-30')).toEqual([['m', 'pending'], ['z', 'pending']])
    expect(day('2026-12-04').getAttribute('aria-label')).toMatch(/Magnesio non preso, Zinco preso/)
    const mark = day('2026-12-04').querySelector<HTMLElement>('[data-supplement="z"]')!
    expect(mark.textContent).toContain('Z')
    expect(mark.textContent).toContain('✓')
    expect(mark.style.getPropertyValue('--supp')).toBe('#dc2626')
  })

  it('il mese mostra tutti gli indicatori e si scorre avanti e indietro', () => {
    seed()
    render(<App />)
    openPage()
    fireEvent.click(screen.getByRole('button', { name: 'Mese' }))
    expect(screen.getByRole('heading', { name: 'Dicembre 2026' })).toBeTruthy()
    expect(marks('2026-12-15')).toEqual([['m', 'upcoming'], ['z', 'upcoming']])
    fireEvent.click(screen.getByRole('button', { name: 'Periodo successivo' }))
    expect(screen.getByRole('heading', { name: 'Gennaio 2027' })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Periodo precedente' }))
    fireEvent.click(screen.getByRole('button', { name: 'Periodo precedente' }))
    expect(screen.getByRole('heading', { name: 'Novembre 2026' })).toBeTruthy()
  })

  it('un giorno passato si corregge nei due sensi senza toccare gli altri', () => {
    seed()
    render(<App />)
    openPage()
    fireEvent.click(day('2026-12-02'))
    const detail = () => region('Dettaglio del giorno')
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
    expect(region('Oggi').textContent).not.toContain('Segnato')
    fireEvent.click(check(region('Oggi'), 'Magnesio'))
    const rows = within(region('Oggi')).getAllByRole('listitem')
    expect(rows[0].textContent).toContain('Segnato alle 14:00')
    expect(rows[1].textContent).not.toContain('Segnato')

    // una correzione di un giorno passato dice anche quando è stata fatta
    fireEvent.click(day('2026-12-02'))
    fireEvent.click(check(region('Dettaglio del giorno'), 'Zinco'))
    expect(region('Dettaglio del giorno').textContent).toContain('Segnato il 4 dic alle 14:00')
    expect(region('Calendario').textContent).not.toContain('Segnato')

    fireEvent.click(check(region('Dettaglio del giorno'), 'Zinco'))
    expect(region('Dettaglio del giorno').textContent).not.toContain('Segnato')
  })

  it('il futuro è in sola lettura', () => {
    seed()
    render(<App />)
    openPage()
    fireEvent.click(day('2026-12-05'))
    const box = check(region('Dettaglio del giorno'), 'Magnesio') as HTMLButtonElement
    expect(box.disabled).toBe(true)
  })

  it('aderenza del periodo per ciascun integratore', () => {
    seed()
    render(<App />)
    openPage()
    fireEvent.click(check(region('Oggi'), 'Magnesio'))
    const rows = within(screen.getByRole('list', { name: 'Aderenza del periodo' })).getAllByRole('listitem')
    expect(rows.map((r) => r.textContent)).toEqual([expect.stringContaining('1 di 5'), expect.stringContaining('0 di 5')])
  })

  it('creazione, modifica, disattivazione, eliminazione e annullamento dalla gestione', () => {
    render(<App />)
    openPage()
    fireEvent.click(screen.getByRole('button', { name: 'Gestisci' }))
    const sheet = () => screen.getByRole('dialog', { name: 'Gestione supplementi' })
    fireEvent.click(within(sheet()).getByRole('button', { name: 'Nuovo supplemento' }))
    fireEvent.change(within(sheet()).getByLabelText('Nome'), { target: { value: 'Creatina' } })
    fireEvent.change(within(sheet()).getByLabelText('Orario (facoltativo)'), { target: { value: '09:15' } })
    fireEvent.click(within(sheet()).getByRole('button', { name: 'domenica' })) // tolta
    fireEvent.click(within(sheet()).getByRole('button', { name: 'Salva' }))
    expect(stored().supplements[0]).toMatchObject({ name: 'Creatina', schedules: [{ weekdays: [1, 2, 3, 4, 5, 6], time: '09:15' }] })

    fireEvent.click(within(sheet()).getByRole('button', { name: /^Creatina/ }))
    fireEvent.change(within(sheet()).getByLabelText('Nome'), { target: { value: 'Creatina monoidrato' } })
    fireEvent.click(within(sheet()).getByRole('checkbox', { name: 'Attivo' }))
    fireEvent.click(within(sheet()).getByRole('button', { name: 'Salva' }))
    expect(within(sheet()).getByRole('button', { name: /non attivo/ })).toBeTruthy()
    expect(within(region('Oggi')).queryAllByRole('checkbox')).toHaveLength(0)

    fireEvent.click(within(sheet()).getByRole('button', { name: /^Creatina/ }))
    fireEvent.click(within(sheet()).getByRole('button', { name: 'Elimina' }))
    expect(stored().supplements[0].deletedOn).toBe('2026-12-04')
    expect(within(sheet()).queryByRole('button', { name: /^Creatina/ })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Annulla' }))
    expect(stored().supplements[0].deletedOn).toBeNull()
  })

  it('mese e homepage riportano la sigla, non solo il colore', () => {
    seed()
    render(<App />)
    expect(screen.getByRole('button', { name: /^Supplementi/ }).textContent).toMatch(/M.*Z/)
    openPage()
    fireEvent.click(screen.getByRole('button', { name: 'Mese' }))
    expect([...day('2026-12-15').querySelectorAll('[data-supplement]')].map((m) => m.textContent)).toEqual(['M', 'Z'])
  })

  it('una seconda eliminazione ha il suo tempo pieno per "Annulla"', () => {
    vi.useFakeTimers({ now: new Date(2026, 11, 4, 14, 0) })
    seed()
    render(<App />)
    openPage()
    fireEvent.click(screen.getByRole('button', { name: 'Gestisci' }))
    const remove = (name: RegExp) => {
      const sheet = screen.getByRole('dialog', { name: 'Gestione supplementi' })
      fireEvent.click(within(sheet).getByRole('button', { name }))
      fireEvent.click(within(sheet).getByRole('button', { name: 'Elimina' }))
    }
    remove(/^Magnesio/)
    act(() => {
      vi.advanceTimersByTime(4500)
    })
    remove(/^Zinco/)
    act(() => {
      vi.advanceTimersByTime(1000)
    })
    expect(screen.getByRole('button', { name: 'Annulla' })).toBeTruthy()
  })

  it('un doppio tocco su "indietro" torna di un solo passo', async () => {
    render(<App />)
    openPage()
    const back = vi.spyOn(window.history, 'back')
    const button = screen.getByRole('button', { name: 'Torna alle attività' })
    fireEvent.click(button)
    fireEvent.click(button)
    expect(back).toHaveBeenCalledTimes(1)
    await waitFor(() => expect(screen.getByRole('heading', { level: 1, name: 'Oggi' })).toBeTruthy())
  })

  it('porta il focus sul titolo della pagina e delle viste del pannello', () => {
    seed()
    render(<App />)
    openPage()
    expect(document.activeElement?.textContent).toBe('Supplementi')
    fireEvent.click(screen.getByRole('button', { name: 'Gestisci' }))
    expect(document.activeElement?.textContent).toBe('I tuoi supplementi')
    fireEvent.click(screen.getByRole('button', { name: 'Nuovo supplemento' }))
    expect(document.activeElement?.textContent).toBe('Nuovo supplemento')
  })

  it('i campi data limitano l’anno e gli errori sono annunciati', () => {
    render(<App />)
    openPage()
    fireEvent.click(screen.getByRole('button', { name: 'Gestisci' }))
    fireEvent.click(screen.getByRole('button', { name: 'Nuovo supplemento' }))
    expect(screen.getByLabelText('Inizio (facoltativo)').getAttribute('max')).toBe('9999-12-31')
    expect(screen.getByLabelText('Fine (facoltativa)').getAttribute('max')).toBe('9999-12-31')
    const live = screen.getByRole('status')
    fireEvent.change(screen.getByLabelText('Nome'), { target: { value: 'Ferro' } })
    fireEvent.change(screen.getByLabelText('Inizio (facoltativo)'), { target: { value: '2026-12-10' } })
    fireEvent.change(screen.getByLabelText('Fine (facoltativa)'), { target: { value: '2026-12-09' } })
    expect(live.textContent).toBe('La data di fine precede quella di inizio.')
  })

  it('spiega perché non si può salvare', () => {
    seed()
    render(<App />)
    openPage()
    fireEvent.click(screen.getByRole('button', { name: 'Gestisci' }))
    fireEvent.click(screen.getByRole('button', { name: 'Nuovo supplemento' }))
    const save = screen.getByRole('button', { name: 'Salva' }) as HTMLButtonElement
    expect(save.disabled).toBe(true)
    fireEvent.change(screen.getByLabelText('Nome'), { target: { value: 'Ferro' } })
    expect(save.disabled).toBe(false)
    fireEvent.change(screen.getByLabelText('Altro colore'), { target: { value: '#2563eb' } })
    expect(save.disabled).toBe(true)
    expect(screen.getByText('Colore già usato da un altro supplemento.')).toBeTruthy()
  })

  it('al passaggio di mezzanotte "Oggi" avanza e ieri resta registrato', () => {
    seed()
    render(<App />)
    openPage()
    fireEvent.click(check(region('Oggi'), 'Magnesio'))
    vi.setSystemTime(new Date(2026, 11, 5, 0, 1))
    act(() => {
      window.dispatchEvent(new Event('focus'))
    })
    expect(checked(check(region('Oggi'), 'Magnesio'))).toBe('false')
    expect(marks('2026-12-04')[0]).toEqual(['m', 'taken'])
  })

  it('dati illeggibili: avviso, sola lettura e contenuto intatto', () => {
    localStorage.setItem(SUPPLEMENTS_KEY, '{rotto')
    render(<App />)
    openPage()
    expect(screen.getByRole('alert').textContent).toMatch(/sola lettura/)
    expect((screen.getByRole('button', { name: 'Gestisci' }) as HTMLButtonElement).disabled).toBe(true)
    expect(localStorage.getItem(SUPPLEMENTS_KEY)).toBe('{rotto')
  })

  it('avvisa se il salvataggio fallisce', () => {
    seed()
    render(<App />)
    openPage()
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('QuotaExceededError')
    })
    fireEvent.click(check(region('Oggi'), 'Magnesio'))
    expect(screen.getByRole('alert').textContent).toMatch(/non è stato salvato/i)
    expect(checked(check(region('Oggi'), 'Magnesio'))).toBe('true')
  })

  it('si aggiorna se un’altra finestra cambia i dati', () => {
    render(<App />)
    seed()
    act(() => {
      window.dispatchEvent(new StorageEvent('storage', { key: SUPPLEMENTS_KEY }))
    })
    expect(screen.getByRole('button', { name: 'Supplementi, 0 di 2 presi oggi' })).toBeTruthy()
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
    fireEvent.click(screen.getByRole('button', { name: 'Gestisci' }))
    const sheet = () => screen.getByRole('dialog', { name: 'Gestione supplementi' })
    fireEvent.click(within(sheet()).getByRole('button', { name: 'Nuovo supplemento' }))
    fireEvent.change(within(sheet()).getByLabelText('Nome'), { target: { value: 'Vitamina D' } })
    fireEvent.change(within(sheet()).getByLabelText('Orario (facoltativo)'), { target: { value: '12:00' } })
    fireEvent.click(within(sheet()).getByRole('button', { name: 'Salva' }))
    fireEvent.click(within(sheet()).getByRole('button', { name: 'Fine' }))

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
    expect(day('2026-12-03').getAttribute('aria-label')).toContain('Vitamina D non preso')

    // Riepilogo settimanale coerente (5 giorni dal 30 nov al 4 dic inclusi)
    const weekRows = () =>
      within(screen.getByRole('list', { name: 'Aderenza del periodo' }))
        .getAllByRole('listitem')
        .map((r) => r.textContent)
    expect(weekRows()).toEqual([
      expect.stringContaining('1 di 5 presi'),
      expect.stringContaining('0 di 5 presi'),
      expect.stringContaining('0 di 5 presi'),
    ])

    // Dettaglio giornaliero di un giorno passato: compare "Non preso" ed è modificabile manualmente in "Preso"
    fireEvent.click(day('2026-12-03'))
    const detail = () => region('Dettaglio del giorno')
    expect(checked(check(detail(), 'Vitamina D'))).toBe('false')
    expect(detail().textContent).toContain('Non preso')
    fireEvent.click(check(detail(), 'Vitamina D'))
    expect(checked(check(detail(), 'Vitamina D'))).toBe('true')
    expect(marks('2026-12-03')).toEqual([
      ['m', 'taken'],
      [vitId, 'taken'],
      ['z', 'pending'],
    ])
    expect(weekRows()).toEqual([
      expect.stringContaining('1 di 5 presi'),
      expect.stringContaining('0 di 5 presi'),
      expect.stringContaining('1 di 5 presi'),
    ])

    // Il giorno futuro resta "In programma" e disattivato
    fireEvent.click(day('2026-12-05'))
    expect((check(detail(), 'Vitamina D') as HTMLButtonElement).disabled).toBe(true)
    expect(detail().textContent).toContain('In programma')

    // Calendario settimanale su settimana precedente: presente retroattivamente
    fireEvent.click(screen.getByRole('button', { name: 'Periodo precedente' }))
    expect(marks('2026-11-25')).toEqual([
      ['m', 'pending'],
      [vitId, 'pending'],
      ['z', 'taken'],
    ])

    // Calendario mensile: presente nel mese corrente e nei mesi passati con riepiloghi coerenti
    fireEvent.click(screen.getByRole('button', { name: 'Vai a oggi' }))
    fireEvent.click(screen.getByRole('button', { name: 'Mese' }))
    expect(screen.getByRole('heading', { name: 'Dicembre 2026' })).toBeTruthy()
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
      expect.stringContaining('1 di 4 presi'),
      expect.stringContaining('0 di 4 presi'),
      expect.stringContaining('1 di 4 presi'),
    ])

    // Mese precedente (Novembre 2026: 30 giorni)
    fireEvent.click(screen.getByRole('button', { name: 'Periodo precedente' }))
    expect(screen.getByRole('heading', { name: 'Novembre 2026' })).toBeTruthy()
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
      expect.stringContaining('0 di 30 presi'),
      expect.stringContaining('1 di 30 presi'),
      expect.stringContaining('0 di 30 presi'),
    ])

    // Registrazione manuale nel mese passato e verifica assenza duplicati + integrità dati preesistenti
    fireEvent.click(day('2026-11-10'))
    fireEvent.click(check(detail(), 'Vitamina D'))
    expect(weekRows()).toEqual([
      expect.stringContaining('0 di 30 presi'),
      expect.stringContaining('1 di 30 presi'),
      expect.stringContaining('1 di 30 presi'),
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
