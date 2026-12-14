import { describe, expect, it } from 'vitest'
import { buildRecover } from './recover'
import { mk } from '../test/fixtures'

const TODAY = '2026-11-19'
const ids = (tasks: ReturnType<typeof mk>[]) => buildRecover(tasks, TODAY).flatMap((d) => d.tasks.map((t) => t.id))

describe('buildRecover', () => {
  it("un'attività non completata di ieri compare", () => {
    expect(ids([mk({ id: 'a', title: 'A', date: '2026-11-18' })])).toEqual(['a'])
  })

  it("un'attività completata di ieri non compare", () => {
    expect(ids([mk({ id: 'a', title: 'A', date: '2026-11-18', completed: true })])).toEqual([])
  })

  it("un'attività di oggi (o futura) non compare", () => {
    expect(ids([mk({ id: 'a', title: 'A', date: TODAY }), mk({ id: 'b', title: 'B', date: '2026-11-20' })])).toEqual([])
  })

  it("un'attività non completata di due o più giorni fa compare, raggruppata per data (più recente prima)", () => {
    const days = buildRecover(
      [
        mk({ id: 'old', title: 'Vecchia', date: '2026-10-01' }),
        mk({ id: 'y', title: 'Ieri', date: '2026-11-18' }),
        mk({ id: 'd2', title: 'Due giorni fa', date: '2026-11-17' }),
        mk({ id: 'd2b', title: 'Due giorni fa bis', date: '2026-11-17' }),
      ],
      TODAY,
    )
    expect(days.map((d) => d.date)).toEqual(['2026-11-18', '2026-11-17', '2026-10-01'])
    expect(days[1].tasks.map((t) => t.id)).toEqual(['d2', 'd2b']) // ordine originale
  })

  it('restituisce gli stessi oggetti salvati (nessuna copia), con data e categoria originali', () => {
    const t = mk({ id: 'a', title: 'A', date: '2026-11-18', categoryId: 'c1' })
    const days = buildRecover([t], TODAY)
    expect(days[0].tasks[0]).toBe(t)
    expect(days[0].tasks[0]).toMatchObject({ date: '2026-11-18', categoryId: 'c1' })
  })

  it('le abitudini di Pratica dei giorni passati non compaiono', () => {
    expect(ids([mk({ id: 'h', title: 'Lettura', date: '2026-11-18', habit: 'lettura' })])).toEqual([])
  })
})
