import type { DayEntry } from '../schedule'
import { colorStyle } from './colorStyle'

interface Props {
  /** Occorrenze di oggi */
  entries: DayEntry[]
  configured: boolean
  labels: Map<string, string>
  onOpen: () => void
}

/** Riga compatta in homepage */
export function SupplementsEntry({ entries, configured, labels, onOpen }: Props) {
  const taken = entries.filter((e) => e.status === 'taken').length
  const summary =
    entries.length > 0
      ? `${taken} of ${entries.length} taken today`
      : configured
        ? 'nothing scheduled today'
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
