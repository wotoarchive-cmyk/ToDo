import { completedLabel } from '../calendar'
import type { DayEntry } from '../schedule'
import { colorStyle } from './colorStyle'

interface Props {
  entries: DayEntry[]
  labels: Map<string, string>
  readOnly: boolean
  onSetTaken: (id: string, date: string, taken: boolean) => void
}

const STATUS = { taken: 'Preso', pending: 'Non preso', upcoming: 'In programma' } as const

/** Occorrenze di un giorno, con la spunta (disattivata per i giorni futuri) */
export function IntakeList({ entries, labels, readOnly, onSetTaken }: Props) {
  return (
    <ul className="supp-list">
      {entries.map((e) => {
        const taken = e.status === 'taken'
        const { id, name, color } = e.supplement
        return (
          <li key={id} className={`supp-item ${e.status}`} style={colorStyle(color)}>
            <button
              className="check"
              role="checkbox"
              aria-checked={taken}
              aria-label={e.time ? `${name}, ore ${e.time}` : name}
              disabled={readOnly || e.status === 'upcoming'}
              onClick={() => onSetTaken(id, e.date, !taken)}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M6.5 12.5l4 4 7-8" />
              </svg>
            </button>
            <span className="supp-badge" aria-hidden="true">
              {labels.get(id)}
            </span>
            <span className="supp-item-name">
              {name}
              {e.completedAt !== null && <span className="supp-done-at">{completedLabel(e.completedAt, e.date)}</span>}
            </span>
            <span className="supp-item-meta">
              {[e.time, STATUS[e.status], e.scheduled ? null : 'fuori programma'].filter(Boolean).join(' · ')}
            </span>
          </li>
        )
      })}
    </ul>
  )
}
