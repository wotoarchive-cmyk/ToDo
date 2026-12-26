import { useEffect, useRef, useState } from 'react'
import type { Task } from '../types'

interface Props {
  task: Task
  onToggle: (id: string) => void
  onEdit: (task: Task) => void
  /** Sola lettura: non si completa né si modifica */
  locked?: boolean
}

// ms: lascia vedere l'animazione prima dello spostamento di sezione
const MOVE_DELAY = 320

export function TaskItem({ task, onToggle, onEdit, locked }: Props) {
  const [animating, setAnimating] = useState(false)
  const busy = useRef(false)
  // durante l'animazione mostra già lo stato finale
  const checked = task.completed !== animating

  // L'attività può restare montata dopo il cambio di stato (es. dentro una categoria
  // ancora da fare): a stato aggiornato si azzera l'animazione in corso.
  useEffect(() => {
    busy.current = false
    setAnimating(false)
  }, [task.completed, locked])

  const toggle = () => {
    if (busy.current) return
    busy.current = true
    setAnimating(true)
    window.setTimeout(() => onToggle(task.id), MOVE_DELAY)
  }

  return (
    <li className={`task${checked ? ' done' : ''}`}>
      <button
        className="check"
        role="checkbox"
        aria-checked={checked}
        aria-label={checked ? 'Mark as to do' : 'Mark as completed'}
        disabled={locked}
        onClick={toggle}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 12.5l4 4 7-8" /></svg>
      </button>
      {task.habit || locked ? (
        // abitudine giornaliera: protetta, non modificabile né eliminabile
        <span className="task-text static">{task.title}</span>
      ) : (
        <button className="task-text" onClick={() => onEdit(task)}>
          {task.title}
        </button>
      )}
    </li>
  )
}
