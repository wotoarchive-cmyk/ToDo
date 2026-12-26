import type { ReactNode } from 'react'
import type { Task } from '../types'
import type { SectionView } from '../lib/view'
import { TaskItem } from './TaskItem'
import { CategoryGroup } from './CategoryGroup'

interface Props {
  title: string
  count: number
  section: SectionView
  empty?: string
  action?: ReactNode
  /** Sezione in secondo piano (le completate) */
  quiet?: boolean
  onToggle: (id: string) => void
  onEdit: (task: Task) => void
  onToggleCollapsed: (id: string, collapsed: boolean) => void
  locked?: boolean
}

export function TaskSection({ title, count, section, empty, action, quiet, onToggle, onEdit, onToggleCollapsed, locked }: Props) {
  const isEmpty = section.loose.length === 0 && section.groups.length === 0
  return (
    <section className={`section${quiet ? ' quiet' : ''}`}>
      <div className="section-head">
        <h2>
          {title} <span className="section-count">{count}</span>
        </h2>
        {action}
      </div>
      {isEmpty ? (
        empty && <p className="empty">{empty}</p>
      ) : (
        <>
          {section.loose.length > 0 && (
            <ul className="task-list">
              {section.loose.map((t) => (
                <TaskItem key={t.id} task={t} onToggle={onToggle} onEdit={onEdit} locked={locked} />
              ))}
            </ul>
          )}
          {section.groups.map((g) => (
            <CategoryGroup
              key={g.category.id}
              category={g.category}
              tasks={g.tasks}
              done={g.done}
              total={g.total}
              onToggleCollapsed={onToggleCollapsed}
              onToggle={onToggle}
              onEdit={onEdit}
              locked={locked}
            />
          ))}
        </>
      )}
    </section>
  )
}
