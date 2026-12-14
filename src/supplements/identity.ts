/** Colore e sigla che identificano ogni integratore in tutta l'app */
import type { Supplement, SupplementData } from './types'

export const COLORS = [
  '#2563eb',
  '#dc2626',
  '#16a34a',
  '#d97706',
  '#9333ea',
  '#0891b2',
  '#db2777',
  '#65a30d',
  '#92400e',
  '#475569',
]

const hex = (n: number) => Math.round(n).toString(16).padStart(2, '0')

function fromHue(hue: number): string {
  const channel = (n: number) => {
    const k = (n + hue / 30) % 12
    return 255 * (0.45 - 0.3 * Math.max(-1, Math.min(k - 3, 9 - k, 1)))
  }
  return `#${hex(channel(0))}${hex(channel(8))}${hex(channel(4))}`
}

/** Il primo colore non ancora usato; finita la tavolozza ne genera di nuovi */
export function nextColor(data: SupplementData): string {
  const used = new Set(data.supplements.map((s) => s.color))
  const free = COLORS.find((c) => !used.has(c))
  if (free) return free
  for (let i = 1; ; i++) {
    const c = fromHue((i * 137.508) % 360)
    if (!used.has(c)) return c
  }
}

const luminance = (color: string) => {
  const lin = (i: number) => {
    const v = parseInt(color.slice(i, i + 2), 16) / 255
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * lin(1) + 0.7152 * lin(3) + 0.0722 * lin(5)
}

/** Rapporto di contrasto WCAG tra due colori "#rrggbb" */
export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

/** Colore del testo leggibile sopra un fondo "#rrggbb": nero o bianco, quello che contrasta di più */
export const inkOn = (color: string): string =>
  contrast(color, '#000000') >= contrast(color, '#ffffff') ? '#000000' : '#ffffff'

/** Sfondi peggiori su cui compare un indicatore, nei due temi (vedi styles/tokens.css) */
export const EDGE_LIGHT = '#ede5d7'
export const EDGE_DARK = '#332a27'

/**
 * Contorno dello stesso colore, scurito (tema chiaro) o schiarito (tema scuro)
 * quanto basta per vedersi sullo sfondo (3:1). Il colore salvato non cambia.
 */
export function edgeOf(color: string, background: string = EDGE_LIGHT): string {
  const target = contrast(background, '#000000') >= contrast(background, '#ffffff') ? 0 : 255
  let edge = color
  while (contrast(edge, background) < 3) {
    edge = `#${[1, 3, 5]
      .map((i) => {
        const v = parseInt(edge.slice(i, i + 2), 16)
        // passo del 10% verso nero o bianco
        return hex(target === 0 ? Math.floor(v * 0.9) : Math.ceil(v + (255 - v) * 0.1))
      })
      .join('')}`
  }
  return edge
}

/** Sigle brevi e distinte: "Z", oppure "Me" / "Ma", oppure "M1", "M2"… */
export function labels(supplements: Supplement[]): Map<string, string> {
  // per caratteri interi: un'emoji non va spezzata a metà
  const initial = (s: Supplement) => ([...s.name][0] ?? '').toUpperCase()
  const two = (s: Supplement) => initial(s) + ([...s.name][1] ?? '').toLowerCase()
  const count = (key: (s: Supplement) => string) =>
    supplements.reduce((m, s) => m.set(key(s), (m.get(key(s)) ?? 0) + 1), new Map<string, number>())
  const ones = count(initial)
  const twos = count(two)
  const out = new Map<string, string>()
  const taken = new Set<string>()
  const assign = (s: Supplement, label: string) => {
    out.set(s.id, label)
    taken.add(label)
  }
  for (const s of supplements) {
    if (ones.get(initial(s)) === 1) assign(s, initial(s))
    else if (twos.get(two(s)) === 1) assign(s, two(s))
  }
  for (const s of supplements) {
    if (out.has(s.id)) continue
    let n = 1
    while (taken.has(`${initial(s)}${n}`)) n++
    assign(s, `${initial(s)}${n}`)
  }
  return out
}
