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
  const when = ['Oggi', 'Ieri', 'Domani'].includes(title) ? title.toLowerCase() : formatLong(date)
  const taken = entries.filter((e) => e.status === 'taken').length
  const summary =
    entries.length > 0
      ? `${taken} di ${entries.length} presi ${when}`
      : configured
        ? `niente in programma ${when}`
        : 'configura'
  return (
    <button className="supp-entry" aria-label={`Supplementi, ${summary}`} onClick={onOpen}>
      <span className="supp-entry-name">Supplementi</span>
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
