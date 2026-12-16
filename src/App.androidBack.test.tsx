import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { StrictMode } from 'react'
import App from './App'
import capacitorConfig from '../capacitor.config'
import { createSupplement } from './supplements/schedule'
import { saveSupplements } from './supplements/storage'
import { emptySupplements } from './supplements/types'

// Confine nativo simulato: replica il plugin ufficiale (handler attivabile + evento "backButton")
const native = vi.hoisted(() => ({
  platform: 'android',
  enabled: false,
  toggles: 0,
  press: null as null | (() => void),
}))
vi.mock('@capacitor/core', () => ({ Capacitor: { getPlatform: () => native.platform } }))
vi.mock('@capacitor/app', () => ({
  App: {
    addListener: async (_event: string, listener: () => void) => {
      native.press = listener
      return { remove: async () => {} }
    },
    toggleBackButtonHandler: async ({ enabled }: { enabled: boolean }) => {
      native.toggles++
      native.enabled = enabled
    },
  },
}))

/** Tasto Indietro di Android. false = l'app non lo intercetta: vale il comportamento di sistema */
function androidBack(): boolean {
  if (!native.enabled) return false
  act(() => native.press!())
  return true
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 11, 4, 14, 0) })
  localStorage.clear()
  window.history.replaceState(null, '')
  native.platform = 'android'
  native.toggles = 0
  saveSupplements(
    createSupplement(
      emptySupplements(),
      'm',
      { name: 'Magnesio', color: '#2563eb', active: true, weekdays: [0, 1, 2, 3, 4, 5, 6], time: null, startDate: null, endDate: null },
      '2026-12-01',
      1,
    ),
  )
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

const click = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }))
const openPage = () => click(/^Supplementi/)
const onPage = () => screen.queryByRole('heading', { level: 1, name: 'Supplementi' }) !== null
const onTasks = () => waitFor(() => expect(screen.getByRole('heading', { level: 1, name: 'Oggi' })).toBeTruthy())
const panel = () => screen.queryByRole('dialog', { name: 'Gestione supplementi' })
const details = () => screen.queryByRole('region', { name: 'Dettaglio del giorno' })
const openDay = () => fireEvent.click(document.querySelector('button[data-date="2026-12-02"]')!)

describe('tasto Indietro di Android', () => {
  it('nella schermata delle attività non viene intercettato, neanche con i suoi pannelli aperti', () => {
    render(<App />)
    expect(androidBack()).toBe(false)
    click('Nuova attività')
    expect(androidBack()).toBe(false)
  })

  it('dalla pagina Supplementi torna alle attività e poi restituisce il tasto al sistema', async () => {
    render(<App />)
    openPage()
    expect(androidBack()).toBe(true)
    await onTasks()
    expect(androidBack()).toBe(false)
  })

  it('aperta da Ieri torna subito alle attività; un altro giorno scelto torna prima a ieri', async () => {
    render(<App />)
    click('Giorno precedente')
    openPage()
    openDay()
    expect(androidBack()).toBe(true)
    expect(document.querySelector('button[data-date="2026-12-03"]')!.getAttribute('aria-pressed')).toBe('true')
    expect(onPage()).toBe(true)
    androidBack()
    await waitFor(() => expect(screen.getByRole('heading', { level: 1, name: 'Ieri' })).toBeTruthy())
  })

  it('chiude prima il dettaglio del giorno', async () => {
    render(<App />)
    openPage()
    openDay()
    expect(androidBack()).toBe(true)
    expect(details()).toBeNull()
    expect(onPage()).toBe(true)
    androidBack()
    await onTasks()
  })

  it('nel pannello di gestione torna dal modulo all’elenco, poi chiude il pannello, poi la pagina', async () => {
    render(<App />)
    openPage()
    click('Gestisci')
    click('Nuovo supplemento')
    androidBack()
    expect(within(panel()!).getByRole('button', { name: 'Nuovo supplemento' })).toBeTruthy()
    androidBack()
    expect(panel()).toBeNull()
    expect(onPage()).toBe(true)
    androidBack()
    await onTasks()
  })

  it('con dettaglio e pannello aperti chiude per primo quello più in alto', () => {
    render(<App />)
    openPage()
    openDay()
    click('Gestisci')
    androidBack()
    expect(panel()).toBeNull()
    expect(details()).toBeTruthy()
    androidBack()
    expect(details()).toBeNull()
    expect(onPage()).toBe(true)
  })

  it('i pannelli chiusi con i pulsanti non restano in coda', async () => {
    render(<App />)
    openPage()
    openDay()
    click('Torna a Oggi')
    click('Gestisci')
    click(/^Magnesio, ogni giorno/)
    click('Fine')
    androidBack()
    await onTasks()
  })

  it('funziona anche in StrictMode e dopo più aperture', async () => {
    render(
      <StrictMode>
        <App />
      </StrictMode>,
    )
    for (let i = 0; i < 3; i++) {
      openPage()
      click('Gestisci')
      androidBack()
      expect(onPage()).toBe(true)
      androidBack()
      await onTasks()
      expect(native.enabled).toBe(false)
    }
  })

  it('dopo un ricaricamento della pagina il gestore rimasto acceso viene spento', () => {
    // il ricaricamento cancella gli ascoltatori ma non lo stato nativo del plugin
    native.enabled = true
    render(<App />)
    expect(androidBack()).toBe(false)
  })

  it('se l’app riparte sulla pagina Supplementi il tasto resta collegato', async () => {
    window.history.replaceState(null, '')
    window.history.pushState({ page: 'supplements' }, '')
    render(<App />)
    expect(onPage()).toBe(true)
    expect(androidBack()).toBe(true)
    await onTasks()
    expect(androidBack()).toBe(false)
  })

  it('fuori da Android non chiama il plugin', () => {
    native.platform = 'web'
    render(<App />)
    openPage()
    click('Gestisci')
    expect(native.toggles).toBe(0)
  })

  it('la configurazione lascia il gestore del plugin spento all’avvio', () => {
    expect(capacitorConfig.plugins?.App?.disableBackButtonHandler).toBe(true)
  })
})
