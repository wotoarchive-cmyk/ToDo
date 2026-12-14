import { useEffect, useRef, useState } from 'react'
import { currentRule } from '../schedule'
import type { Supplement, SupplementData, SupplementInput } from '../types'
import { useBackLayer } from '../useBackLayer'
import { colorStyle } from './colorStyle'
import { SupplementForm, WEEKDAYS } from './SupplementForm'

interface Props {
  data: SupplementData
  labels: Map<string, string>
  onCreate: (input: SupplementInput) => void
  onUpdate: (id: string, input: SupplementInput) => void
  onDelete: (id: string) => void
  onClose: () => void
}

const NEW = 'new'

function summary(s: Supplement): string {
  const r = currentRule(s)
  const days =
    r.weekdays.length === 7
      ? 'ogni giorno'
      : WEEKDAYS.filter((w) => r.weekdays.includes(w.day))
          .map((w) => w.name.slice(0, 3))
          .join(', ')
  return [r.active ? null : 'non attivo', days, r.time].filter(Boolean).join(' · ')
}

/** Pannello di gestione: elenco dei supplementi e modulo di inserimento/modifica */
export function SupplementManager({ data, labels, onCreate, onUpdate, onDelete, onClose }: Props) {
  const [editing, setEditing] = useState<string | null>(null)
  const list = data.supplements.filter((s) => !s.deletedOn)
  const supplement = list.find((s) => s.id === editing) ?? null
  const showForm = editing === NEW || supplement !== null

  // Indietro di Android dal modulo torna all'elenco
  useBackLayer(showForm, () => setEditing(null))

  const title = useRef<HTMLSpanElement>(null)
  useEffect(() => title.current?.focus(), [editing])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <>
      <div className="backdrop open" onClick={onClose} />
      <div className="sheet sheet-tall supp-sheet open" role="dialog" aria-label="Gestione supplementi">
        <div className="sheet-head">
          <span ref={title} tabIndex={-1}>
            {editing === NEW ? 'Nuovo supplemento' : supplement ? 'Modifica supplemento' : 'I tuoi supplementi'}
          </span>
          <button type="button" className="text-btn" onClick={onClose}>
            Fine
          </button>
        </div>

        {showForm ? (
          <SupplementForm
            key={editing}
            data={data}
            supplement={supplement}
            onSave={(input) => {
              if (supplement) onUpdate(supplement.id, input)
              else onCreate(input)
              setEditing(null)
            }}
            onDelete={() => {
              if (supplement) onDelete(supplement.id)
              setEditing(null)
            }}
            onCancel={() => setEditing(null)}
          />
        ) : (
          <>
            {list.length === 0 ? (
              <p className="empty">Nessun supplemento.</p>
            ) : (
              <ul className="cat-manage">
                {list.map((s) => (
                  <li key={s.id} style={colorStyle(s.color)}>
                    <span className="supp-badge" aria-hidden="true">
                      {labels.get(s.id)}
                    </span>
                    <button className="cat-manage-name" aria-label={`${s.name}, ${summary(s)}`} onClick={() => setEditing(s.id)}>
                      {s.name}
                      <span className="supp-summary">{summary(s)}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <div className="sheet-actions">
              <button type="button" className="primary-btn" onClick={() => setEditing(NEW)}>
                Nuovo supplemento
              </button>
            </div>
          </>
        )}
      </div>
    </>
  )
}
