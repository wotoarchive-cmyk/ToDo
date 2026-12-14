/**
 * Preferenze di aspetto: solo interfaccia, in chiavi proprie ("todo:ui:*").
 * Non leggono né scrivono i dati di attività e integratori.
 *
 * Lo script in index.html applica le stesse regole prima del primo disegno: tenerli allineati.
 */
export type Theme = 'dark' | 'light'

export interface Appearance {
  theme: Theme
  /** Grana della carta sullo sfondo */
  texture: boolean
}

export const THEME_KEY = 'todo:ui:theme'
export const TEXTURE_KEY = 'todo:ui:texture'

/** Colore dello sfondo, per le barre di sistema: uguale a --bg in styles/tokens.css */
const BACKGROUND: Record<Theme, string> = { dark: '#191716', light: '#f4ede1' }

const read = (key: string) => {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

export function loadAppearance(): Appearance {
  return { theme: read(THEME_KEY) === 'light' ? 'light' : 'dark', texture: read(TEXTURE_KEY) !== 'off' }
}

export function saveAppearance({ theme, texture }: Appearance): void {
  try {
    localStorage.setItem(THEME_KEY, theme)
    localStorage.setItem(TEXTURE_KEY, texture ? 'on' : 'off')
  } catch {
    /* preferenza non salvata: resta valida fino alla chiusura */
  }
}

export function applyAppearance({ theme, texture }: Appearance): void {
  const root = document.documentElement
  root.dataset.theme = theme
  root.dataset.texture = texture ? 'on' : 'off'
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', BACKGROUND[theme])
}
