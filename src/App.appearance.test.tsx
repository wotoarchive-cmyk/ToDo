import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import App from './App'
import indexHtml from '../index.html?raw'
import { V2_RAW } from './test/fixtures'

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 10, 18, 14, 0) })
  localStorage.clear()
  localStorage.setItem('todo:v2', JSON.stringify(V2_RAW))
  window.history.replaceState(null, '')
  delete document.documentElement.dataset.theme
  delete document.documentElement.dataset.texture
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

const click = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }))
const panel = () => screen.getByRole('dialog', { name: 'Appearance' })
/** Contenuto salvato (l'ordine delle chiavi JSON non conta) */
const data = () =>
  ['todo:v3', 'todo:supplements:v1', 'todo:v2'].map((k) => JSON.parse(localStorage.getItem(k) ?? 'null'))

describe('pannello Aspetto', () => {
  it("l'app si avvia in tema scuro con la grana attiva", () => {
    render(<App />)
    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(document.documentElement.dataset.texture).toBe('on')
  })

  it('il passaggio al chiaro e ritorno non altera i dati ed è persistente', () => {
    const first = render(<App />)
    const before = data()
    click('Appearance')
    fireEvent.click(within(panel()).getByRole('button', { name: 'Light' }))
    expect(document.documentElement.dataset.theme).toBe('light')
    expect(data()).toEqual(before)

    first.unmount()
    render(<App />) // "riavvio"
    expect(document.documentElement.dataset.theme).toBe('light')
    click('Appearance')
    fireEvent.click(within(panel()).getByRole('button', { name: 'Dark' }))
    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(data()).toEqual(before)
  })

  it('la grana si disattiva e resta disattivata', () => {
    const first = render(<App />)
    click('Appearance')
    fireEvent.click(within(panel()).getByRole('switch', { name: /Paper grain/ }))
    expect(document.documentElement.dataset.texture).toBe('off')
    first.unmount()
    render(<App />)
    expect(document.documentElement.dataset.texture).toBe('off')
  })

  it('"Fine" chiude il pannello', () => {
    render(<App />)
    click('Appearance')
    fireEvent.click(within(panel()).getByRole('button', { name: 'Done' }))
    expect(screen.queryByRole('dialog', { name: 'Appearance' })).toBeNull()
  })
})

describe('avvio senza flash', () => {
  // lo script in index.html imposta il tema prima del primo disegno
  const run = () => new Function(/<script>([\s\S]*?)<\/script>/.exec(indexHtml)![1])()

  it('senza preferenze sceglie lo scuro', () => {
    run()
    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(document.documentElement.dataset.texture).toBe('on')
  })

  it('rispetta la scelta salvata', () => {
    localStorage.setItem('todo:ui:theme', 'light')
    localStorage.setItem('todo:ui:texture', 'off')
    run()
    expect(document.documentElement.dataset.theme).toBe('light')
    expect(document.documentElement.dataset.texture).toBe('off')
  })
})
