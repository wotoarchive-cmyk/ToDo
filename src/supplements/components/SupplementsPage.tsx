import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Toast } from '../../components/Toast'
import { pastDayLabel } from '../../lib/dates'
import { labels as buildLabels } from '../identity'
import { dayEntries } from '../schedule'
import { useBackLayer } from '../useBackLayer'
import type { SupplementsStore } from '../useSupplements'
import { IntakeList } from './IntakeList'
import { SupplementCalendar } from './SupplementCalendar'
import { SupplementManager } from './SupplementManager'

interface Props {
  store: SupplementsStore
  /** Giorno consultato nella schermata delle attività */
  date: string
  today: string
  onBack: () => void
}

export function SupplementsPage({ store, date, today, onBack }: Props) {
  const { data, readOnly, saveFailed } = store
  // Giorno di apertura (null = oggi, anche dopo mezzanotte) e giorno scelto nella pagina
  const opened = date === today ? null : date
  const [picked, setPicked] = useState<string | null>(null)
  const [anchor, setAnchor] = useState<string | null>(opened)
  const selected = picked ?? opened ?? today
  const isToday = selected === today
  const dayList = useRef<HTMLElement>(null)
  const [managing, setManaging] = useState(false)
  const [deleted, setDeleted] = useState<string | null>(null)
  const labels = useMemo(() => buildLabels(data.supplements), [data.supplements])
  const entries = useMemo(() => dayEntries(data, selected, today), [data, selected, today])
  const closeManager = useCallback(() => setManaging(false), [])
  const dismissToast = useCallback(() => setDeleted(null), [])
  const title = useRef<HTMLHeadingElement>(null)
  // all'apertura il focus passa al titolo, per tastiera e lettori di schermo
  useEffect(() => title.current?.focus(), [])
  const pick = (day: string) => {
    setPicked(day === (opened ?? today) ? null : day)
    setAnchor(day === today ? null : day)
  }
  // Indietro di Android: chiude il livello aperto per ultimo (pannello, dettaglio, pagina)
  useBackLayer(true, onBack)
  useBackLayer(picked !== null, () => {
    setPicked(null)
    setAnchor(opened)
  })
  useBackLayer(managing, closeManager)

  return (
    <>
      <header className="supp-header">
        <button className="icon-btn" aria-label="Back to tasks" onClick={onBack}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
        </button>
        <h1 ref={title} tabIndex={-1}>
          Supplements
        </h1>
        <button className="link-btn" disabled={readOnly} onClick={() => setManaging(true)}>
          Manage
        </button>
      </header>

      {readOnly && (
        <p className="supp-alert" role="alert">
          Saved supplement data can’t be read in full. This section is read-only and the original content is left
          unchanged.
        </p>
      )}
      {saveFailed && (
        <p className="supp-alert" role="alert">
          Warning: your last change wasn’t saved (storage is full or unavailable).
        </p>
      )}

      <main>
        <section ref={dayList} className="section supp-day-list" aria-label={isToday ? 'Today' : 'Day details'}>
          <div className="section-head">
            <h2>
              {isToday ? 'Today' : pastDayLabel(selected, today)} <span className="section-count">{entries.length}</span>
            </h2>
            {!isToday && (
              <button className="link-btn" onClick={() => pick(today)}>
                Back to Today
              </button>
            )}
          </div>
          {entries.length > 0 ? (
            <IntakeList entries={entries} labels={labels} readOnly={readOnly} onSetTaken={store.setTaken} />
          ) : (
            <p className="empty">
              {!data.supplements.some((s) => !s.deletedOn)
                ? 'No supplements. Tap “Manage” to add one.'
                : isToday
                  ? 'Nothing scheduled for today.'
                  : 'No supplements scheduled.'}
            </p>
          )}
        </section>

        <SupplementCalendar
          data={data}
          today={today}
          labels={labels}
          selected={selected}
          anchor={anchor}
          onAnchor={setAnchor}
          onToday={() => pick(today)}
          onSelect={(day) => {
            pick(day)
            // l’elenco è sopra il calendario: se è fuori schermo, lo si riporta in vista
            dayList.current?.scrollIntoView?.({ block: 'nearest' })
          }}
        />
      </main>

      {managing && (
        <SupplementManager
          data={data}
          labels={labels}
          onCreate={store.create}
          onUpdate={store.update}
          onDelete={(id) => {
            store.remove(id)
            setDeleted(id)
          }}
          onClose={closeManager}
        />
      )}
      {deleted && (
        <Toast
          key={deleted}
          message="Supplement deleted"
          actionLabel="Undo"
          onAction={() => {
            store.restore(deleted)
            setDeleted(null)
          }}
          onDismiss={dismissToast}
        />
      )}
    </>
  )
}
