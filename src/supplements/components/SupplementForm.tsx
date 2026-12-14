import { useState } from 'react'
import { COLORS, nextColor } from '../identity'
import { currentRule, validateInput, type InputError } from '../schedule'
import type { Supplement, SupplementData, SupplementInput } from '../types'
import { colorStyle } from './colorStyle'

interface Props {
  data: SupplementData
  /** null = nuovo supplemento */
  supplement: Supplement | null
  onSave: (input: SupplementInput) => void
  onDelete: () => void
  onCancel: () => void
}

/** Da lunedì a domenica, con i valori di Date.getDay() */
export const WEEKDAYS = [
  { day: 1, short: 'L', name: 'lunedì' },
  { day: 2, short: 'M', name: 'martedì' },
  { day: 3, short: 'M', name: 'mercoledì' },
  { day: 4, short: 'G', name: 'giovedì' },
  { day: 5, short: 'V', name: 'venerdì' },
  { day: 6, short: 'S', name: 'sabato' },
  { day: 0, short: 'D', name: 'domenica' },
]

const COLOR_NAMES = ['blu', 'rosso', 'verde', 'ambra', 'viola', 'ciano', 'rosa', 'lime', 'marrone', 'grigio']

const MESSAGES: Record<Exclude<InputError, 'name'>, string> = {
  color: 'Colore già usato da un altro supplemento.',
  weekdays: 'Scegli almeno un giorno.',
  date: 'Data non valida.',
  range: 'La data di fine precede quella di inizio.',
}

function initial(data: SupplementData, s: Supplement | null): SupplementInput {
  if (!s) {
    return {
      name: '',
      color: nextColor(data),
      active: true,
      weekdays: WEEKDAYS.map((w) => w.day),
      time: null,
      startDate: null,
      endDate: null,
    }
  }
  const { active, weekdays, time, startDate, endDate } = currentRule(s)
  return { name: s.name, color: s.color, active, weekdays, time, startDate, endDate }
}

export function SupplementForm({ data, supplement, onSave, onDelete, onCancel }: Props) {
  const [input, setInput] = useState(() => initial(data, supplement))
  const set = (patch: Partial<SupplementInput>) => setInput((i) => ({ ...i, ...patch }))
  const error = validateInput(data, input, supplement?.id)
  const used = new Set(data.supplements.filter((s) => s.id !== supplement?.id).map((s) => s.color))

  const toggleDay = (day: number) =>
    set({ weekdays: input.weekdays.includes(day) ? input.weekdays.filter((d) => d !== day) : [...input.weekdays, day] })

  return (
    <form
      className="supp-form"
      onSubmit={(e) => {
        e.preventDefault()
        if (!error) onSave(input)
      }}
    >
      <input
        className="sheet-input"
        aria-label="Nome"
        placeholder="Nome del supplemento"
        value={input.name}
        maxLength={40}
        autoComplete="off"
        enterKeyHint="done"
        onChange={(e) => set({ name: e.target.value })}
      />

      <div className="supp-swatches" role="group" aria-label="Colore">
        {COLORS.map((c, i) => (
          <button
            key={c}
            type="button"
            className="supp-swatch"
            style={colorStyle(c)}
            aria-label={`Colore ${COLOR_NAMES[i]}`}
            aria-pressed={input.color === c}
            disabled={used.has(c)}
            onClick={() => set({ color: c })}
          >
            {input.color === c ? '✓' : ''}
          </button>
        ))}
        <input
          type="color"
          className="supp-custom"
          aria-label="Altro colore"
          value={input.color}
          onChange={(e) => set({ color: e.target.value.toLowerCase() })}
        />
      </div>

      <div className="supp-weekdays" role="group" aria-label="Giorni">
        {WEEKDAYS.map((w) => (
          <button
            key={w.day}
            type="button"
            className="supp-weekday-btn"
            aria-label={w.name}
            aria-pressed={input.weekdays.includes(w.day)}
            onClick={() => toggleDay(w.day)}
          >
            {w.short}
          </button>
        ))}
      </div>

      <label className="sheet-field">
        <span>Orario (facoltativo)</span>
        <input type="time" value={input.time ?? ''} onChange={(e) => set({ time: e.target.value || null })} />
      </label>
      <label className="sheet-field">
        <span>Inizio (facoltativo)</span>
        <input type="date" max="9999-12-31" value={input.startDate ?? ''} onChange={(e) => set({ startDate: e.target.value || null })} />
      </label>
      <label className="sheet-field">
        <span>Fine (facoltativa)</span>
        <input type="date" max="9999-12-31" value={input.endDate ?? ''} onChange={(e) => set({ endDate: e.target.value || null })} />
      </label>
      <label className="supp-active">
        <input type="checkbox" checked={input.active} onChange={(e) => set({ active: e.target.checked })} />
        Attivo
      </label>

      <p className="hint">
        {supplement
          ? 'Le modifiche al programma valgono da oggi: i giorni passati non cambiano.'
          : 'Senza data di inizio vale anche per i giorni passati.'}
      </p>
      <p className="supp-error" role="status">
        {error && error !== 'name' ? MESSAGES[error] : ''}
      </p>

      <div className="sheet-actions">
        {supplement && (
          <button type="button" className="danger-btn" onClick={onDelete}>
            Elimina
          </button>
        )}
        <button type="button" className="text-btn" onClick={onCancel}>
          Indietro
        </button>
        <button type="submit" className="primary-btn" disabled={error !== null}>
          Salva
        </button>
      </div>
    </form>
  )
}
