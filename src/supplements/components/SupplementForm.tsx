import { useState } from 'react'
import { COLORS, nextColor } from '../identity'
import { currentRule, validateInput, type InputError } from '../schedule'
import type { Supplement, SupplementData, SupplementInput } from '../types'
import { colorStyle } from './colorStyle'

interface Props {
  data: SupplementData
  /** null = nuovo integratore */
  supplement: Supplement | null
  onSave: (input: SupplementInput) => void
  onDelete: () => void
  onCancel: () => void
}

/** Da lunedì a domenica, con i valori di Date.getDay() */
export const WEEKDAYS = [
  { day: 1, short: 'M', name: 'Monday' },
  { day: 2, short: 'T', name: 'Tuesday' },
  { day: 3, short: 'W', name: 'Wednesday' },
  { day: 4, short: 'T', name: 'Thursday' },
  { day: 5, short: 'F', name: 'Friday' },
  { day: 6, short: 'S', name: 'Saturday' },
  { day: 0, short: 'S', name: 'Sunday' },
]

const COLOR_NAMES = ['blue', 'red', 'green', 'amber', 'purple', 'cyan', 'pink', 'lime', 'brown', 'grey']

const MESSAGES: Record<Exclude<InputError, 'name'>, string> = {
  color: 'Colour already used by another supplement.',
  weekdays: 'Choose at least one day.',
  date: 'Invalid date.',
  range: 'The end date is before the start date.',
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
        aria-label="Name"
        placeholder="Supplement name"
        value={input.name}
        maxLength={40}
        autoComplete="off"
        enterKeyHint="done"
        onChange={(e) => set({ name: e.target.value })}
      />

      <div className="supp-swatches" role="group" aria-label="Colour">
        {COLORS.map((c, i) => (
          <button
            key={c}
            type="button"
            className="supp-swatch"
            style={colorStyle(c)}
            aria-label={`Colour ${COLOR_NAMES[i]}`}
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
          aria-label="Other colour"
          value={input.color}
          onChange={(e) => set({ color: e.target.value.toLowerCase() })}
        />
      </div>

      <div className="supp-weekdays" role="group" aria-label="Days">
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
        <span>Time (optional)</span>
        <input type="time" value={input.time ?? ''} onChange={(e) => set({ time: e.target.value || null })} />
      </label>
      <label className="sheet-field">
        <span>Start (optional)</span>
        <input type="date" max="9999-12-31" value={input.startDate ?? ''} onChange={(e) => set({ startDate: e.target.value || null })} />
      </label>
      <label className="sheet-field">
        <span>End (optional)</span>
        <input type="date" max="9999-12-31" value={input.endDate ?? ''} onChange={(e) => set({ endDate: e.target.value || null })} />
      </label>
      <label className="supp-active">
        <input type="checkbox" checked={input.active} onChange={(e) => set({ active: e.target.checked })} />
        Active
      </label>

      <p className="hint">
        {supplement
          ? 'Schedule changes apply from today: past days don’t change.'
          : 'Without a start date it also applies to past days.'}
      </p>
      <p className="supp-error" role="status">
        {error && error !== 'name' ? MESSAGES[error] : ''}
      </p>

      <div className="sheet-actions">
        {supplement && (
          <button type="button" className="danger-btn" onClick={onDelete}>
            Delete
          </button>
        )}
        <button type="button" className="text-btn" onClick={onCancel}>
          Back
        </button>
        <button type="submit" className="primary-btn" disabled={error !== null}>
          Save
        </button>
      </div>
    </form>
  )
}
