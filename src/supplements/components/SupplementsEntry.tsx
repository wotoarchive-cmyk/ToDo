import { dayTitle, formatLong } from '../../lib/dates'
import type { DayEntry } from '../schedule'
import { colorStyle } from './colorStyle'

interface Props {
  /** Occorrenze del giorno consultato */
  entries: DayEntry[]
  date: string
  today: string
  configured: boolean
  labels: Map<string, string>
  onOpen: () => void
}

/** Riga compatta in homepage */
export function SupplementsEntry({ entries, date, today, configured, labels, onOpen }: Props) {
  const title = dayTitle(date, today)
  const when = ['Today', 'Yesterday', 'Tomorrow'].includes(title) ? title.toLowerCase() : `on ${formatLong(date)}`
  const taken = entries.filter((e) => e.status === 'taken').length
  const summary =
    entries.length > 0
      ? `${taken} of ${entries.length} taken ${when}`
      : configured
        ? `nothing scheduled ${when}`
        : 'set up'
  return (
    <button className="supp-entry" aria-label={`Supplements, ${summary}`} onClick={onOpen}>
      <span className="supp-entry-name">Supplements</span>
      <span className="supp-entry-marks" aria-hidden="true">
        {entries.map((e) => (
          <span key={e.supplement.id} className={`supp-mark small ${e.status}`} style={colorStyle(e.supplement.color)}>
            {labels.get(e.supplement.id)}
          </span>
        ))}
      </span>
      <span className="supp-entry-count">{entries.length > 0 ? `${taken}/${entries.length}` : summary}</span>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M9 6l6 6-6 6" />
      </svg>
    </button>
  )
}
