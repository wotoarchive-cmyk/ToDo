import type { Category, Task } from '../types'
import { TaskItem } from './TaskItem'

interface Props {
  category: Category
  /** Attività della categoria da mostrare in questa sezione */
  tasks: Task[]
  /** Completate / totale della categoria nel giorno selezionato */
  done: number
  total: number
  onToggleCollapsed: (id: string, collapsed: boolean) => void
  onToggle: (id: string) => void
  onEdit: (task: Task) => void
  locked?: boolean
}

export function CategoryGroup({ category, tasks, done, total, onToggleCollapsed, onToggle, onEdit, locked }: Props) {
  const open = !category.collapsed
  return (
    <div className={`cat${open ? ' open' : ''}${category.key ? ' cat-permanent' : ''}`}>
      <button
        className="cat-head"
        aria-expanded={open}
        aria-label={`${category.name}, ${done} of ${total} completed`}
        onClick={() => onToggleCollapsed(category.id, open)}
      >
        <svg className="chevron" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M9 6l6 6-6 6" />
        </svg>
        <svg className="folder" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
        </svg>
        <span className="cat-name">{category.name}</span>
        <span className="cat-count">
          {done}/{total}
        </span>
      </button>
      {open && (
        <ul className="cat-children">
          {tasks.map((t) => (
            <TaskItem key={t.id} task={t} onToggle={onToggle} onEdit={onEdit} locked={locked} />
          ))}
        </ul>
      )}
    </div>
  )
}
