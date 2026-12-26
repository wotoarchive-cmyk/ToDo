import { useState } from 'react'
import type { Task } from '../types'
import type { RecoverDay } from '../lib/recover'
import { pastDayLabel } from '../lib/dates'
import { TaskItem } from './TaskItem'

interface Props {
  days: RecoverDay[]
  today: string
  onToggle: (id: string) => void
  onEdit: (task: Task) => void
  locked?: boolean
}

// Solo preferenza di interfaccia (aperta/chiusa): non tocca i dati delle attività
const UI_KEY = 'todo:ui:recover-open'
const readOpen = () => {
  try {
    return localStorage.getItem(UI_KEY) === '1'
  } catch {
    return false
  }
}

export function RecoverSection({ days, today, onToggle, onEdit, locked }: Props) {
  const [open, setOpen] = useState(readOpen)
  const count = days.reduce((n, d) => n + d.tasks.length, 0)
  if (count === 0) return null

  const toggleOpen = () => {
    setOpen(!open)
    try {
      localStorage.setItem(UI_KEY, open ? '0' : '1')
    } catch {
      /* preferenza non salvata: nessun problema */
    }
  }

  return (
    <section className="section recover" aria-label="Catch up">
      <div className={`cat${open ? ' open' : ''}`}>
        <button
          className="cat-head"
          aria-expanded={open}
          aria-label={`Catch up, ${count} from previous days`}
          onClick={toggleOpen}
        >
          <svg className="chevron" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M9 6l6 6-6 6" />
          </svg>
          <svg className="folder" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 7v5l3 2M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z" />
          </svg>
          <span className="cat-name">Catch up</span>
          <span className="cat-count">{count}</span>
        </button>
        {open &&
          days.map((d) => (
            <div key={d.date} className="recover-day">
              <h3 className="recover-date">{pastDayLabel(d.date, today)}</h3>
              <ul className="cat-children">
                {d.tasks.map((t) => (
                  <TaskItem key={t.id} task={t} onToggle={onToggle} onEdit={onEdit} locked={locked} />
                ))}
              </ul>
            </div>
          ))}
      </div>
    </section>
  )
}
