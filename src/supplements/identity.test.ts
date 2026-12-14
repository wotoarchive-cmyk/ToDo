import { describe, expect, it } from 'vitest'
import { COLORS, contrast, EDGE_DARK, edgeOf, inkOn, labels, nextColor } from './identity'
import { createSupplement } from './schedule'
import { emptySupplements } from './types'

const add = (names: string[]) =>
  names.reduce(
    (d, name, i) =>
      createSupplement(
        d,
        `s${i}`,
        { name, color: nextColor(d), active: true, weekdays: [1], time: null, startDate: null, endDate: null },
        '2026-12-04',
        1,
      ),
    emptySupplements(),
  )

describe('identità visiva', () => {
  it('ogni integratore riceve un colore diverso, anche oltre la tavolozza', () => {
    const d = add(Array.from({ length: COLORS.length + 5 }, (_, i) => `n${i}`))
    expect(d.supplements).toHaveLength(COLORS.length + 5)
    expect(new Set(d.supplements.map((s) => s.color)).size).toBe(COLORS.length + 5)
  })

  it('sigle distinte anche con iniziali o nomi uguali', () => {
    const l = labels(add(['Magnesio', 'Melatonina', 'Zinco', 'Magnesio']).supplements)
    const all = ['s0', 's1', 's2', 's3'].map((id) => l.get(id)!)
    expect(new Set(all).size).toBe(4)
    expect(l.get('s2')).toBe('Z')
    expect(l.get('s1')).toBe('Me')
  })

  it('testo leggibile su colori chiari e scuri', () => {
    expect(inkOn('#fde047')).toBe('#000000')
    expect(inkOn('#1e3a8a')).toBe('#ffffff')
    for (let v = 0; v < 256; v += 3) {
      const grey = `#${v.toString(16).padStart(2, '0').repeat(3)}`
      expect(contrast(grey, inkOn(grey))).toBeGreaterThanOrEqual(4.5)
    }
  })

  it('il contorno resta visibile sullo sfondo anche con colori chiarissimi', () => {
    for (const c of ['#ffffff', '#fafaf9', '#fde047', '#65a30d', '#7dd3fc']) {
      expect(contrast(edgeOf(c), '#fafaf9')).toBeGreaterThanOrEqual(3)
    }
    expect(edgeOf('#2563eb')).toBe('#2563eb')
  })

  it('sul tema scuro il contorno si schiarisce fino a restare visibile', () => {
    for (const c of ['#000000', '#1c1917', '#92400e', '#475569', '#2563eb']) {
      expect(contrast(edgeOf(c, EDGE_DARK), EDGE_DARK)).toBeGreaterThanOrEqual(3)
    }
    expect(edgeOf('#fde047', EDGE_DARK)).toBe('#fde047')
  })

  it('sigle integre con le emoji e mai duplicate', () => {
    expect(labels(add(['💊 Ferro']).supplements).get('s0')).toBe('💊')
    const l = [...labels(add(['M1', 'Magnesio', 'Magn']).supplements).values()]
    expect(new Set(l).size).toBe(3)
  })
})
