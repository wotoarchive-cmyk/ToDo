/**
 * Allinea la parte Android al tema scelto: icone delle barre di sistema, sfondo della finestra,
 * dialoghi nativi (data, ora, elenco, colore) e tema usato al prossimo avvio.
 */
import { Capacitor, registerPlugin, SystemBars, SystemBarsStyle } from '@capacitor/core'
import type { Theme } from './preferences'

interface AppearancePlugin {
  setTheme(options: { theme: Theme }): Promise<void>
}

let plugin: AppearancePlugin | undefined

export async function syncNativeTheme(theme: Theme): Promise<void> {
  try {
    if (Capacitor.getPlatform() !== 'android') return
    plugin ??= registerPlugin<AppearancePlugin>('Appearance')
    // prima il tema dell'app (modalità notte), poi le icone delle barre
    await plugin.setTheme({ theme })
    // "Dark" = contenuti chiari su sfondo scuro
    await SystemBars.setStyle({ style: theme === 'dark' ? SystemBarsStyle.Dark : SystemBarsStyle.Light })
  } catch {
    /* plugin non disponibile: resta il tema della pagina */
  }
}
