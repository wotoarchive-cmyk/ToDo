import { useMemo, useState } from 'react'
import { addDays, formatLong, parseKey } from '../../lib/dates'
import { monthGrid, monthTitle, shiftMonth, weekDays, weekTitle } from '../calendar'
import { adherence, entriesByDate, type DayEntry } from '../schedule'
import type { SupplementData } from '../types'
import { colorStyle } from './colorStyle'

interface Props {
  data: SupplementData
  today: string
  labels: Map<string, string>
  selected: string
  /** Data che decide il periodo mostrato; null = segue la giornata corrente, anche dopo mezzanotte */
  anchor: string | null
  onAnchor: (date: string) => void
  onSelect: (date: string) => void
  /** Torna alla giornata corrente: selezione e periodo */
  onToday: () => void
}

type View = 'week' | 'month'

const HEADINGS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const SPOKEN = { taken: 'taken', pending: 'not taken', upcoming: 'scheduled' } as const

const dayLabel = (date: string, entries: DayEntry[]) =>
  `${formatLong(date)}: ${
    entries.length ? entries.map((e) => `${e.supplement.name} ${SPOKEN[e.status]}`).join(', ') : 'no supplements'
  }`

export function SupplementCalendar({ data, today, labels, selected, anchor, onAnchor, onSelect, onToday }: Props) {
  const [view, setView] = useState<View>('week')
  const shown = anchor ?? today

  const weeks = useMemo(
    () => (view === 'week' ? [weekDays(shown).map((date) => ({ date, inMonth: true }))] : monthGrid(shown)),
    [view, shown],
  )
  const dates = useMemo(() => weeks.flat().map((c) => c.date), [weeks])
  const periodDates = useMemo(() => weeks.flat().filter((c) => c.inMonth).map((c) => c.date), [weeks])
  const entries = useMemo(() => entriesByDate(data, dates, today), [data, dates, today])
  const rows = useMemo(() => adherence(data, periodDates, today), [data, periodDates, today])

  const shift = (delta: number) => onAnchor(view === 'week' ? addDays(shown, delta * 7) : shiftMonth(shown, delta))
  const containsToday = periodDates.includes(today)

  return (
    <section className="section supp-calendar" aria-label="Calendar">
      <div className="supp-views">
        {(['week', 'month'] as const).map((v) => (
          <button key={v} className="supp-view" aria-pressed={view === v} onClick={() => setView(v)}>
            {v === 'week' ? 'Week' : 'Month'}
          </button>
        ))}
        {!containsToday && (
          <button className="chip" onClick={onToday}>
            Go to today
          </button>
        )}
      </div>

      <div className="day-nav">
        <button className="icon-btn" aria-label="Previous period" onClick={() => shift(-1)}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
        </button>
        <h2 className="supp-period">{view === 'week' ? weekTitle(shown) : monthTitle(shown)}</h2>
        <button className="icon-btn" aria-label="Next period" onClick={() => shift(1)}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>
        </button>
      </div>

      <div className={`supp-grid ${view}`}>
        {HEADINGS.map((h) => (
          <span key={h} className="supp-weekday" aria-hidden="true">
            {h}
          </span>
        ))}
        {weeks.flat().map(({ date, inMonth }) => {
          const list = entries.get(date)!
          return (
            <button
              key={date}
              data-date={date}
              className={`supp-day${inMonth ? '' : ' outside'}${date === today ? ' today' : ''}`}
              aria-label={dayLabel(date, list)}
              aria-pressed={date === selected}
              aria-current={date === today ? 'date' : undefined}
              onClick={() => onSelect(date)}
            >
              <span className="supp-num">{parseKey(date).getDate()}</span>
              <span className="supp-marks" aria-hidden="true">
                {list.map((e) => (
                  <span
                    key={e.supplement.id}
                    className={`supp-mark${view === 'month' ? ' small' : ''} ${e.status}`}
                    data-supplement={e.supplement.id}
                    data-status={e.status}
                    style={colorStyle(e.supplement.color)}
                  >
                    {labels.get(e.supplement.id)}
                    {view === 'week' && e.status === 'taken' && <span className="supp-tick">✓</span>}
                  </span>
                ))}
              </span>
            </button>
          )
        })}
      </div>

      <p className="supp-key">
        <span className="supp-dot taken" /> taken
        <span className="supp-dot pending" /> not taken
        <span className="supp-dot upcoming" /> scheduled
      </p>

      {rows.length > 0 && (
        <ul className="supp-adherence" aria-label="Period adherence">
          {rows.map((r) => (
            <li key={r.supplement.id} style={colorStyle(r.supplement.color)}>
              <span className="supp-badge" aria-hidden="true">
                {labels.get(r.supplement.id)}
              </span>
              <span className="supp-item-name">{r.supplement.name}</span>
              <span className="supp-item-meta">
                {r.scheduled > 0 ? `${r.taken} of ${r.scheduled} taken` : r.upcoming > 0 ? 'scheduled' : 'off schedule'}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
