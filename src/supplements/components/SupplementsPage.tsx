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
        <button className="icon-btn" aria-label="Torna alle attività" onClick={onBack}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
        </button>
        <h1 ref={title} tabIndex={-1}>
          Supplementi
        </h1>
        <button className="link-btn" disabled={readOnly} onClick={() => setManaging(true)}>
          Gestisci
        </button>
      </header>

      {readOnly && (
        <p className="supp-alert" role="alert">
          I dati salvati dei supplementi non sono leggibili per intero. La sezione è in sola lettura e il contenuto
          originale non viene modificato.
        </p>
      )}
      {saveFailed && (
        <p className="supp-alert" role="alert">
          Attenzione: l’ultimo cambiamento non è stato salvato (spazio esaurito o memoria non disponibile).
        </p>
      )}

      <main>
        <section className="section" aria-label="Oggi">
          <div className="section-head">
            <h2>
              Oggi <span className="section-count">{todays.length}</span>
            </h2>
          </div>
          {todays.length > 0 ? (
            <IntakeList entries={todays} {...listProps} />
          ) : (
            <p className="empty">
              {data.supplements.some((s) => !s.deletedOn)
                ? 'Niente in programma per oggi.'
                : 'Nessun supplemento. Tocca “Gestisci” per aggiungerne uno.'}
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
          <section className="section" aria-label="Dettaglio del giorno">
            <div className="section-head">
              <h2>{formatLong(selected)}</h2>
              <button className="link-btn" onClick={() => setSelected(null)}>
                Chiudi
              </button>
            </div>
            {details.length > 0 ? (
              <IntakeList entries={details} {...listProps} />
            ) : (
              <p className="empty">Nessun supplemento in programma.</p>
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
          message="Supplemento eliminato"
          actionLabel="Annulla"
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
