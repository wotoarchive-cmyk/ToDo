import { dayTitle, formatLong } from '../lib/dates'

interface Props {
  date: string
  today: string
  done: number
  total: number
  onShift: (delta: number) => void
  onPick: (date: string) => void
  onToday: () => void
}

export function DayHeader({ date, today, done, total, onShift, onPick, onToday }: Props) {
  const isToday = date === today
  return (
    <header className={`day-header${total === 0 ? ' empty' : ''}`}>
      <div className="day-nav">
        <button className="icon-btn" aria-label="Giorno precedente" onClick={() => onShift(-1)}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
        </button>
        <label className="date-label">
          {formatLong(date)}
          <input
            type="date"
            value={date}
            aria-label="Scegli una data"
            onChange={(e) => e.target.value && onPick(e.target.value)}
          />
        </label>
        <button className="icon-btn" aria-label="Giorno successivo" onClick={() => onShift(1)}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>
        </button>
      </div>
      <div className="day-title-row">
        <h1>{dayTitle(date, today)}</h1>
        {!isToday && (
          <button className="chip" onClick={onToday}>
            Torna a Oggi
          </button>
        )}
      </div>
      {total > 0 && <p className="day-count">{`${done} di ${total} completate`}</p>}
    </header>
  )
}
