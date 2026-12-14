import { describe, expect, it } from 'vitest'
import {
  adherence,
  createSupplement,
  currentRule,
  dayEntries,
  deleteSupplement,
  isScheduled,
  restoreSupplement,
  setActive,
  setTaken,
  updateSupplement,
} from './schedule'
import { emptySupplements, type SupplementData, type SupplementInput } from './types'

// 2026-12-04 è un venerdì
const TODAY = '2026-12-04'
const NOW = 1_000

const input = (over: Partial<SupplementInput> = {}): SupplementInput => ({
  name: 'Magnesio',
  color: '#2563eb',
  active: true,
  weekdays: [0, 1, 2, 3, 4, 5, 6],
  time: null,
  startDate: null,
  endDate: null,
  ...over,
})

const make = (over: Partial<SupplementInput> = {}, today = TODAY, id = 'a', data = emptySupplements()) =>
  createSupplement(data, id, input(over), today, NOW)

const one = (d: SupplementData, id = 'a') => d.supplements.find((s) => s.id === id)!
const status = (d: SupplementData, date: string, today = TODAY) => dayEntries(d, date, today).map((e) => e.status)

describe('creazione, modifica, eliminazione', () => {
  it('crea un integratore con id, colore, orario e timestamp', () => {
    const d = make({ name: '  Magnesio  ', time: '08:30' })
    expect(one(d)).toMatchObject({ id: 'a', name: 'Magnesio', color: '#2563eb', createdAt: NOW, updatedAt: NOW, deletedOn: null })
    expect(currentRule(one(d))).toMatchObject({ time: '08:30', active: true, effectiveFrom: TODAY })
  })

  it('rifiuta nome vuoto, nessun giorno, fine prima dell’inizio e colore già usato', () => {
    const d = make()
    expect(make({ name: '   ' }).supplements).toHaveLength(0)
    expect(make({ weekdays: [] }).supplements).toHaveLength(0)
    expect(make({ startDate: '2026-12-10', endDate: '2026-12-09' }).supplements).toHaveLength(0)
    expect(createSupplement(d, 'b', input({ color: '#2563EB' }), TODAY, NOW)).toBe(d)
  })

  it('rinominare e ricolorare non crea una nuova versione di programmazione', () => {
    const d = updateSupplement(make(), 'a', input({ name: 'Zinco', color: '#dc2626' }), '2026-12-20', 2_000)
    expect(one(d)).toMatchObject({ name: 'Zinco', color: '#dc2626', createdAt: NOW, updatedAt: 2_000 })
    expect(one(d).schedules).toHaveLength(1)
  })

  it('salvare senza cambiamenti non modifica nulla', () => {
    const d = make()
    expect(updateSupplement(d, 'a', input(), '2026-12-20', 2_000)).toBe(d)
  })

  it('eliminare nasconde da oggi ma conserva lo storico; Annulla ripristina', () => {
    let d = make({}, '2026-12-01')
    d = setTaken(d, 'a', '2026-12-02', true, TODAY, NOW)
    const gone = deleteSupplement(d, 'a', TODAY, 2_000)
    expect(gone.records).toEqual(d.records)
    expect(status(gone, '2026-12-02')).toEqual(['taken'])
    expect(status(gone, '2026-12-03')).toEqual(['pending'])
    expect(status(gone, TODAY)).toEqual([])
    expect(status(restoreSupplement(gone, 'a', 3_000), TODAY)).toEqual(['pending'])
  })

  it('disattivare e riattivare lascia un buco senza toccare il passato', () => {
    let d = make({}, '2026-12-01')
    d = setActive(d, 'a', false, '2026-12-03', NOW)
    d = setActive(d, 'a', true, '2026-12-06', NOW)
    const on = (k: string) => isScheduled(one(d), k)
    expect([on('2026-12-02'), on('2026-12-03'), on('2026-12-05'), on('2026-12-06')]).toEqual([true, false, false, true])
  })
})

describe('programmazione settimanale', () => {
  it('solo nei giorni della settimana scelti', () => {
    const d = make({ weekdays: [1, 3] }) // lunedì e mercoledì
    const days = ['2026-12-07', '2026-12-08', '2026-12-09', '2026-12-10'].map((k) => isScheduled(one(d), k))
    expect(days).toEqual([true, false, true, false])
  })

  it('rispetta data di inizio e fine, estremi compresi', () => {
    const d = make({ startDate: '2026-12-08', endDate: '2026-12-10' })
    const days = ['2026-12-07', '2026-12-08', '2026-12-10', '2026-12-11'].map((k) => isScheduled(one(d), k))
    expect(days).toEqual([false, true, true, false])
  })

  it('senza data di inizio vale anche nei giorni passati; con una data di inizio la rispetta', () => {
    expect(isScheduled(one(make()), '2026-12-03')).toBe(true)
    expect(isScheduled(one(make()), '2026-11-01')).toBe(true)
    expect(isScheduled(one(make()), '2025-01-15')).toBe(true)
    const back = make({ startDate: '2026-12-01' })
    expect(isScheduled(one(back), '2026-11-30')).toBe(false)
    expect(isScheduled(one(back), '2026-12-01')).toBe(true)
  })

  it('attraversa fine mese, fine anno e cambio ora legale', () => {
    const d = make({}, '2026-03-27')
    for (const k of ['2026-03-29', '2026-10-25', '2026-12-31', '2027-01-01', '2028-02-29']) {
      expect(isScheduled(one(d), k)).toBe(true)
    }
  })
})

describe('modifiche alla programmazione', () => {
  it('valgono da oggi e non riscrivono il passato', () => {
    let d = make({ weekdays: [1], time: '08:00' }, '2026-11-23') // lunedì
    d = updateSupplement(d, 'a', input({ weekdays: [2], time: '21:00' }), TODAY, 2_000)
    expect(isScheduled(one(d), '2026-11-30')).toBe(true) // lunedì passato
    expect(isScheduled(one(d), '2026-12-01')).toBe(false) // martedì passato
    expect(isScheduled(one(d), '2026-12-07')).toBe(false)
    expect(isScheduled(one(d), '2026-12-08')).toBe(true)
    expect(dayEntries(d, '2026-11-30', TODAY)[0].time).toBe('08:00')
    expect(dayEntries(d, '2026-12-08', TODAY)[0].time).toBe('21:00')
  })

  it('spostare la data di inizio nel passato con una modifica non riscrive i giorni già esclusi', () => {
    let d = make({ startDate: '2026-12-01' }, '2026-12-01')
    d = updateSupplement(d, 'a', input({ startDate: '2026-11-01' }), TODAY, 2_000)
    expect(isScheduled(one(d), '2026-11-15')).toBe(false)
    expect(isScheduled(one(d), '2026-12-01')).toBe(true)
  })

  it('più modifiche nello stesso giorno restano una sola versione', () => {
    let d = make({}, '2026-12-01')
    d = updateSupplement(d, 'a', input({ weekdays: [1] }), TODAY, NOW)
    d = updateSupplement(d, 'a', input({ weekdays: [2] }), TODAY, NOW)
    expect(one(d).schedules.map((v) => v.effectiveFrom)).toEqual(['2026-12-01', TODAY])
  })

  it('con l’orologio tornato indietro le versioni precedenti a oggi restano', () => {
    let d = make({}, '2026-12-01')
    d = updateSupplement(d, 'a', input({ weekdays: [1] }), '2026-12-10', NOW)
    d = updateSupplement(d, 'a', input({ weekdays: [2] }), TODAY, NOW)
    expect(one(d).schedules.map((v) => v.effectiveFrom)).toEqual(['2026-12-01', TODAY])
    expect(isScheduled(one(d), '2026-12-03')).toBe(true)
  })

  it('non cambia mai le registrazioni', () => {
    let d = make({}, '2026-12-01')
    d = setTaken(d, 'a', '2026-12-02', true, TODAY, NOW)
    const next = updateSupplement(d, 'a', input({ weekdays: [1] }), TODAY, 2_000)
    expect(next.records).toEqual(d.records)
  })

  it('gli orari di completamento restano identici dopo ogni tipo di modifica', () => {
    let d = make({ time: '08:00' }, '2026-12-01')
    d = setTaken(d, 'a', '2026-12-01', true, '2026-12-01', 111_111)
    d = setTaken(d, 'a', '2026-12-02', true, '2026-12-02', 222_222)
    const original = structuredClone(d.records)
    d = updateSupplement(d, 'a', input({ weekdays: [1], time: '21:00', endDate: '2026-12-31' }), TODAY, 2_000)
    d = updateSupplement(d, 'a', input({ name: 'Zinco', color: '#dc2626', weekdays: [1] }), TODAY, 3_000)
    d = setActive(d, 'a', false, TODAY, 4_000)
    d = setActive(d, 'a', true, '2026-12-05', 5_000)
    d = deleteSupplement(d, 'a', '2026-12-05', 6_000)
    d = restoreSupplement(d, 'a', 7_000)
    expect(d.records).toEqual(original)
    expect(dayEntries(d, '2026-12-01', TODAY)).toMatchObject([{ status: 'taken', completedAt: 111_111 }])
  })

  it('quanto spuntato oggi resta visibile anche se oggi esce dal programma', () => {
    let d = make({}, '2026-12-01')
    d = setTaken(d, 'a', TODAY, true, TODAY, NOW)
    d = updateSupplement(d, 'a', input({ weekdays: [1] }), TODAY, 2_000)
    expect(dayEntries(d, TODAY, TODAY)).toMatchObject([{ status: 'taken', scheduled: false }])
    d = setTaken(d, 'a', TODAY, false, TODAY, 3_000)
    expect(dayEntries(d, TODAY, TODAY)).toEqual([]) // fuori programma e non presa: nulla da mostrare
    expect(d.records).toHaveLength(1)
  })

  it('una spunta annullata non fa ricomparire un integratore eliminato o disattivato', () => {
    let d = make({}, '2026-12-01')
    d = setTaken(d, 'a', TODAY, true, TODAY, NOW)
    d = setTaken(d, 'a', TODAY, false, TODAY, NOW)
    expect(status(deleteSupplement(d, 'a', TODAY, 2_000), TODAY)).toEqual([])
    expect(status(setActive(d, 'a', false, TODAY, 2_000), TODAY)).toEqual([])
  })

  it('rifiuta date che al riavvio non sarebbero leggibili', () => {
    expect(make({ endDate: '20261-12-31' }).supplements).toHaveLength(0)
    expect(make({ startDate: '+020261-01-01' }).supplements).toHaveLength(0)
  })
})

describe('registrazioni', () => {
  it('nulla è completato automaticamente: in attesa, in programma, non previsto', () => {
    const d = make({ weekdays: [5] }, '2026-11-27')
    expect(d.records).toEqual([])
    expect(status(d, '2026-11-27')).toEqual(['pending'])
    expect(status(d, TODAY)).toEqual(['pending'])
    expect(status(d, '2026-12-11')).toEqual(['upcoming'])
    expect(status(d, '2026-12-03')).toEqual([])
  })

  it('segnare due volte non duplica e conserva l’orario di completamento', () => {
    let d = setTaken(make(), 'a', TODAY, true, TODAY, 5_000)
    const again = setTaken(d, 'a', TODAY, true, TODAY, 9_000)
    expect(again).toBe(d)
    expect(d.records).toEqual([{ supplementId: 'a', date: TODAY, status: 'taken', completedAt: 5_000, updatedAt: 5_000 }])
    d = setTaken(d, 'a', TODAY, false, TODAY, 6_000)
    expect(d.records).toEqual([{ supplementId: 'a', date: TODAY, status: 'not_taken', completedAt: null, updatedAt: 6_000 }])
    d = setTaken(d, 'a', TODAY, true, TODAY, 7_000)
    expect(d.records).toHaveLength(1)
  })

  it('correggere un giorno passato, nei due sensi, non tocca le altre date', () => {
    let d = make({}, '2026-12-01')
    d = setTaken(d, 'a', '2026-12-01', true, TODAY, NOW)
    d = setTaken(d, 'a', '2026-12-02', true, TODAY, NOW)
    d = setTaken(d, 'a', '2026-12-02', false, TODAY, 2_000)
    d = setTaken(d, 'a', '2026-12-03', true, TODAY, 3_000)
    expect(['2026-12-01', '2026-12-02', '2026-12-03', TODAY].map((k) => status(d, k)[0])).toEqual([
      'taken',
      'pending',
      'taken',
      'pending',
    ])
  })

  it('non si registra il futuro né un giorno non previsto', () => {
    const d = make({ weekdays: [5] })
    expect(setTaken(d, 'a', '2026-12-11', true, TODAY, NOW)).toBe(d)
    expect(setTaken(d, 'a', '2026-12-03', true, TODAY, NOW)).toBe(d)
    expect(setTaken(d, 'nessuno', TODAY, true, TODAY, NOW)).toBe(d)
  })

  it('al passaggio di mezzanotte ogni data resta distinta', () => {
    let d = setTaken(make(), 'a', TODAY, true, TODAY, NOW)
    expect(status(d, '2026-12-05', '2026-12-05')).toEqual(['pending'])
    expect(status(d, TODAY, '2026-12-05')).toEqual(['taken'])
    d = setTaken(d, 'a', '2026-12-05', true, '2026-12-05', NOW)
    expect(d.records.map((r) => r.date)).toEqual([TODAY, '2026-12-05'])
  })
})

describe('più integratori e aderenza', () => {
  const three = () => {
    let d = make({ name: 'Zinco', color: '#dc2626', time: '20:00' }, '2026-12-01', 'z')
    d = createSupplement(d, 'c', input({ name: 'Creatina', color: '#16a34a' }), '2026-12-01', NOW)
    return createSupplement(d, 'a', input({ time: '08:00' }), '2026-12-01', NOW)
  }

  it('più integratori nello stesso giorno, ordinati per orario (senza orario in fondo), indipendenti', () => {
    const d = setTaken(three(), 'z', '2026-12-02', true, TODAY, NOW)
    expect(dayEntries(d, '2026-12-02', TODAY).map((e) => [e.supplement.id, e.status])).toEqual([
      ['a', 'pending'],
      ['z', 'taken'],
      ['c', 'pending'],
    ])
  })

  it('conta solo le occorrenze previste fino a oggi, incluse le date retroattive', () => {
    let d = three()
    d = setTaken(d, 'a', '2026-12-01', true, TODAY, NOW)
    d = setTaken(d, 'a', '2026-12-02', true, TODAY, NOW)
    const res = adherence(d, ['2026-11-30', '2026-12-01', '2026-12-02', TODAY, '2026-12-05'], TODAY)
    expect(res.find((r) => r.supplement.id === 'a')).toMatchObject({ taken: 2, scheduled: 4, upcoming: 1 })
    expect(res.find((r) => r.supplement.id === 'z')).toMatchObject({ taken: 0, scheduled: 4, upcoming: 1 })
  })

  it('distingue ciò che è ancora in programma da ciò che ne è uscito', () => {
    let d = make({}, TODAY)
    expect(adherence(d, ['2026-12-05'], TODAY)[0]).toMatchObject({ scheduled: 0, upcoming: 1 })
    d = setTaken(d, 'a', TODAY, true, TODAY, NOW)
    d = deleteSupplement(d, 'a', TODAY, NOW)
    expect(adherence(d, [TODAY, '2026-12-05'], TODAY)[0]).toMatchObject({ scheduled: 0, upcoming: 0 })
  })
})

describe('storico retroattivo', () => {
  it('un integratore aggiunto oggi compare ieri e in tutto lo storico precedente come non preso, senza generare record', () => {
    const d = make({ name: 'Vitamina D', color: '#16a34a', time: '09:00' }, TODAY, 'v')
    expect(d.records).toEqual([])
    for (const past of ['2026-12-03', '2026-11-30', '2026-10-15', '2025-01-01']) {
      expect(dayEntries(d, past, TODAY)).toMatchObject([
        { supplement: { id: 'v' }, date: past, time: '09:00', status: 'pending', completedAt: null, scheduled: true },
      ])
    }
    expect(dayEntries(d, '2026-12-05', TODAY)).toMatchObject([
      { supplement: { id: 'v' }, date: '2026-12-05', status: 'upcoming', completedAt: null, scheduled: true },
    ])
  })

  it('un giorno passato retroattivo può essere segnato come preso e annullato senza creare duplicati', () => {
    let d = make({}, TODAY, 'v')
    d = setTaken(d, 'v', '2026-11-15', true, TODAY, 5_000)
    expect(dayEntries(d, '2026-11-15', TODAY)).toMatchObject([{ status: 'taken', completedAt: 5_000 }])
    expect(d.records).toHaveLength(1)

    // seconda chiamata identica: nessun duplicato
    expect(setTaken(d, 'v', '2026-11-15', true, TODAY, 6_000)).toBe(d)
    expect(d.records).toHaveLength(1)

    // torna non preso: aggiorna il record esistente senza duplicare
    d = setTaken(d, 'v', '2026-11-15', false, TODAY, 7_000)
    expect(dayEntries(d, '2026-11-15', TODAY)).toMatchObject([{ status: 'pending', completedAt: null }])
    expect(d.records).toEqual([
      { supplementId: 'v', date: '2026-11-15', status: 'not_taken', completedAt: null, updatedAt: 7_000 },
    ])
  })

  it('aggiungere un integratore oggi e segnare giorni passati non altera le registrazioni degli altri integratori', () => {
    let d = make({ name: 'Magnesio', color: '#2563eb' }, '2026-11-01', 'm')
    d = setTaken(d, 'm', '2026-11-28', true, TODAY, 1_000)
    d = setTaken(d, 'm', '2026-12-02', true, TODAY, 2_000)
    const beforeOther = structuredClone(d.records)

    d = createSupplement(d, 'v', input({ name: 'Vitamina D', color: '#16a34a' }), TODAY, 3_000)
    expect(d.records).toEqual(beforeOther)

    d = setTaken(d, 'v', '2026-12-02', true, TODAY, 4_000)
    expect(d.records.filter((r) => r.supplementId === 'm')).toEqual(beforeOther)
    expect(dayEntries(d, '2026-12-02', TODAY).map((e) => [e.supplement.id, e.status])).toEqual([
      ['m', 'taken'],
      ['v', 'taken'],
    ])
    expect(dayEntries(d, '2026-11-28', TODAY).map((e) => [e.supplement.id, e.status])).toEqual([
      ['m', 'taken'],
      ['v', 'pending'],
    ])
  })

  it('rispetta i giorni della settimana, startDate ed endDate anche retroattivamente', () => {
    // lunedì (1) e mercoledì (3), senza startDate ma con endDate
    const d = make({ weekdays: [1, 3], endDate: '2026-12-09' }, TODAY, 'v')
    // 2026-11-30 è lunedì, 2026-12-01 martedì, 2026-12-02 mercoledì, 2026-12-14 lunedì dopo endDate
    expect(isScheduled(one(d, 'v'), '2026-11-30')).toBe(true)
    expect(isScheduled(one(d, 'v'), '2026-12-01')).toBe(false)
    expect(isScheduled(one(d, 'v'), '2026-12-02')).toBe(true)
    expect(isScheduled(one(d, 'v'), '2026-12-09')).toBe(true)
    expect(isScheduled(one(d, 'v'), '2026-12-14')).toBe(false)

    // con startDate esplicita, prima di startDate non compare
    const bounded = make({ startDate: '2026-12-02', endDate: '2026-12-06' }, TODAY, 'b')
    expect(isScheduled(one(bounded, 'b'), '2026-12-01')).toBe(false)
    expect(isScheduled(one(bounded, 'b'), '2026-12-02')).toBe(true)
    expect(isScheduled(one(bounded, 'b'), '2026-12-06')).toBe(true)
    expect(isScheduled(one(bounded, 'b'), '2026-12-07')).toBe(false)
  })

  it('calcola aderenza coerente su un mese passato per un integratore creato oggi', () => {
    let d = make({ name: 'Omega 3', color: '#0891b2' }, TODAY, 'o')
    // 4 giorni di novembre 2026, 1 segnato preso retroattivamente
    d = setTaken(d, 'o', '2026-11-10', true, TODAY, 9_000)
    const dates = ['2026-11-09', '2026-11-10', '2026-11-11', '2026-11-12']
    expect(adherence(d, dates, TODAY)).toMatchObject([{ supplement: { id: 'o' }, taken: 1, scheduled: 4, upcoming: 0 }])
  })
})
