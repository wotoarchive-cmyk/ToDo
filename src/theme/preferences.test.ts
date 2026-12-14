import { beforeEach, describe, expect, it } from 'vitest'
import { applyAppearance, loadAppearance, saveAppearance, TEXTURE_KEY, THEME_KEY } from './preferences'

beforeEach(() => {
  localStorage.clear()
  document.head.innerHTML = '<meta name="theme-color" content="">'
})

describe('preferenze di aspetto', () => {
  it('senza nulla di salvato: tema scuro e grana attiva', () => {
    expect(loadAppearance()).toEqual({ theme: 'dark', texture: true })
  })

  it('un valore sconosciuto ricade sul tema scuro', () => {
    localStorage.setItem(THEME_KEY, 'viola')
    expect(loadAppearance().theme).toBe('dark')
  })

  it('salva e rilegge la scelta', () => {
    saveAppearance({ theme: 'light', texture: false })
    expect(localStorage.getItem(THEME_KEY)).toBe('light')
    expect(localStorage.getItem(TEXTURE_KEY)).toBe('off')
    expect(loadAppearance()).toEqual({ theme: 'light', texture: false })
  })

  it('scrive solo le proprie chiavi e non tocca i dati', () => {
    localStorage.setItem('todo:v3', 'attività')
    localStorage.setItem('todo:supplements:v1', 'integratori')
    saveAppearance({ theme: 'light', texture: false })
    expect(localStorage.getItem('todo:v3')).toBe('attività')
    expect(localStorage.getItem('todo:supplements:v1')).toBe('integratori')
    expect(localStorage.length).toBe(4)
  })

  it('applica tema, grana e colore delle barre al documento', () => {
    applyAppearance({ theme: 'light', texture: false })
    expect(document.documentElement.dataset.theme).toBe('light')
    expect(document.documentElement.dataset.texture).toBe('off')
    expect(document.querySelector('meta[name="theme-color"]')!.getAttribute('content')).toBe('#f4ede1')
    applyAppearance({ theme: 'dark', texture: true })
    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(document.documentElement.dataset.texture).toBe('on')
    expect(document.querySelector('meta[name="theme-color"]')!.getAttribute('content')).toBe('#191716')
  })
})
