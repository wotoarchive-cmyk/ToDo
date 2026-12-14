/**
 * Tasto "Indietro" di Android per la pagina Supplementi e i suoi pannelli.
 *
 * Il gestore del plugin @capacitor/app è spento all'avvio (capacitor.config.ts) e viene acceso
 * solo finché c'è un livello aperto: altrimenti "Indietro" resta quello di sistema.
 * Ogni pressione chiude il livello aperto per ultimo.
 */
import { useEffect, useRef } from 'react'
import { App } from '@capacitor/app'
import { Capacitor } from '@capacitor/core'

type Layer = { current: () => void }

const layers: Layer[] = []
let listening = false

const ignore = () => {
  /* plugin non disponibile (APK non aggiornato): restano i pulsanti sullo schermo */
}

function sync() {
  if (!listening) {
    listening = true
    App.addListener('backButton', () => layers[layers.length - 1]?.current()).catch(ignore)
  }
  App.toggleBackButtonHandler({ enabled: layers.length > 0 }).catch(ignore)
}

/**
 * All'avvio allinea il gestore nativo ai livelli aperti: dopo un ricaricamento della pagina
 * Capacitor cancella gli ascoltatori ma il gestore può restare acceso, bloccando "Indietro".
 */
export function useBackSync(): void {
  useEffect(() => {
    // gli effetti dei figli vengono prima: qui i livelli già aperti sono tutti registrati
    if (Capacitor.getPlatform() === 'android') sync()
  }, [])
}

export function useBackLayer(active: boolean, onBack: () => void): void {
  // sempre l'ultima funzione, senza spostare il livello nella pila a ogni render
  const layer = useRef(onBack)
  useEffect(() => {
    layer.current = onBack
  })

  useEffect(() => {
    if (!active || Capacitor.getPlatform() !== 'android') return
    layers.push(layer)
    sync()
    return () => {
      layers.splice(layers.indexOf(layer), 1)
      sync()
    }
  }, [active])
}
