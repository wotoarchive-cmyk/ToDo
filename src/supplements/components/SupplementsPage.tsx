import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Toast } from '../../components/Toast'
import { formatLong } from '../../lib/dates'
import { labels as buildLabels } from '../identity'
import { dayEntries } from '../schedule'
import { useBackLayer } from '../useBackLayer'
import type { SupplementsStore } from '../useSupplements'
import { IntakeList } from './IntakeList'
import { SupplementCalendar } from './SupplementCalendar'
import { SupplementManager } from './SupplementManager'

interface Props {
  store: SupplementsStore
  today: string
  onBack: () => void
}

export function SupplementsPage({ store, today, onBack }: Props) {
  const { data, readOnly, saveFailed } = store
  const [selected, setSelected] = useState<string | null>(null)
  const [managing, setManaging] = useState(false)
  const [deleted, setDeleted] = useState<string | null>(null)
  const labels = useMemo(() => buildLabels(data.supplements), [data.supplements])
  const todays = useMemo(() => dayEntries(data, today, today), [data, today])
  const details = useMemo(() => (selected ? dayEntries(data, selected, today) : []), [data, selected, today])
  const closeManager = useCallback(() => setManaging(false), [])
  const dismissToast = useCallback(() => setDeleted(null), [])
  const title = useRef<HTMLHeadingElement>(null)
  // all'apertura il focus passa al titolo, per tastiera e lettori di schermo
  useEffect(() => title.current?.focus(), [])
  const listProps = { labels, readOnly, onSetTaken: store.setTaken }
  // Indietro di Android: chiude il livello aperto per ultimo (pannello, dettaglio, pagina)
  useBackLayer(true, onBack)
  useBackLayer(selected !== null, () => setSelected(null))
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
        <section className="section" aria-label="Today">
          <div className="section-head">
            <h2>
              Today <span className="section-count">{todays.length}</span>
            </h2>
          </div>
          {todays.length > 0 ? (
            <IntakeList entries={todays} {...listProps} />
          ) : (
            <p className="empty">
              {data.supplements.some((s) => !s.deletedOn)
                ? 'Nothing scheduled for today.'
                : 'No supplements. Tap “Manage” to add one.'}
            </p>
          )}
        </section>

        <SupplementCalendar
          data={data}
          today={today}
          labels={labels}
          selected={selected}
          onSelect={(date) => setSelected((s) => (s === date ? null : date))}
        />

        {selected && (
          <section className="section" aria-label="Day details">
            <div className="section-head">
              <h2>{formatLong(selected)}</h2>
              <button className="link-btn" onClick={() => setSelected(null)}>
                Close
              </button>
            </div>
            {details.length > 0 ? (
              <IntakeList entries={details} {...listProps} />
            ) : (
              <p className="empty">No supplements scheduled.</p>
            )}
          </section>
        )}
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
