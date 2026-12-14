import type { CSSProperties } from 'react'
import { EDGE_DARK, edgeOf, inkOn } from '../identity'

/** Variabili CSS del colore identificativo; il contorno giusto per il tema lo sceglie il CSS */
export const colorStyle = (color: string) =>
  ({
    '--supp': color,
    '--supp-ink': inkOn(color),
    '--supp-edge-light': edgeOf(color),
    '--supp-edge-dark': edgeOf(color, EDGE_DARK),
  }) as CSSProperties
