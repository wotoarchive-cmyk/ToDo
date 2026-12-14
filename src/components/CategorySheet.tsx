import { useEffect, useState } from 'react'
import type { Category } from '../types'

interface Props {
  open: boolean
  categories: Category[]
  onAdd: (name: string) => void
  onRename: (id: string, name: string) => void
  onDelete: (id: string) => void
  onClose: () => void
}

export function CategorySheet({ open, categories, onAdd, onRename, onDelete, onClose }: Props) {
  const [name, setName] = useState('')
  const [editing, setEditing] = useState<string | null>(null)
  const [draft, setDraft] = useState('')

  useEffect(() => {
    if (!open) {
      setEditing(null)
      setName('')
    }
  }, [open])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  const submitNew = (e: React.FormEvent) => {
    e.preventDefault()
    const n = name.trim()
    if (!n) return
    onAdd(n)
    setName('')
  }

  const startEdit = (c: Category) => {
    setEditing(c.id)
    setDraft(c.name)
  }

  const commitEdit = () => {
    const n = draft.trim()
    if (editing && n) onRename(editing, n)
    setEditing(null)
  }

  const tab = open ? 0 : -1

  return (
    <>
      <div className={`backdrop${open ? ' open' : ''}`} onClick={onClose} />
      <div
        className={`sheet sheet-tall${open ? ' open' : ''}`}
        aria-hidden={!open}
        role="dialog"
        aria-label="Categorie"
      >
        <div className="sheet-head">
          <span>Categorie</span>
          <button type="button" className="text-btn" tabIndex={tab} onClick={onClose}>
            Fine
          </button>
        </div>

        <form className="cat-add" onSubmit={submitNew}>
          <input
            className="sheet-input"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Nuova categoria"
            enterKeyHint="done"
            autoComplete="off"
            maxLength={40}
            tabIndex={tab}
          />
          <button type="submit" className="primary-btn" tabIndex={tab} disabled={!name.trim()}>
            Aggiungi
          </button>
        </form>

        {categories.length === 0 ? (
          <p className="empty">Nessuna categoria creata.</p>
        ) : (
          <ul className="cat-manage">
            {categories.map((c) => (
              <li key={c.id}>
                <svg className="folder" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
                </svg>
                {c.key ? (
                  // categoria permanente: non si rinomina né si elimina
                  <span className="cat-manage-name static">
                    {c.name} <span className="perm">permanente</span>
                  </span>
                ) : editing === c.id ? (
                  <input
                    className="cat-rename"
                    autoFocus
                    value={draft}
                    maxLength={40}
                    enterKeyHint="done"
                    onChange={(e) => setDraft(e.target.value)}
                    onBlur={commitEdit}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') e.currentTarget.blur()
                      if (e.key === 'Escape') {
                        e.stopPropagation()
                        setEditing(null)
                      }
                    }}
                  />
                ) : (
                  <button className="cat-manage-name" tabIndex={tab} onClick={() => startEdit(c)}>
                    {c.name}
                  </button>
                )}
                {!c.key && (
                  <button
                    className="icon-btn"
                    aria-label={`Elimina ${c.name}`}
                    tabIndex={tab}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => onDelete(c.id)}
                  >
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1l1-12M9 7V4h6v3" />
                    </svg>
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
        {categories.length > 0 && <p className="hint">Tocca il nome per rinominare. Eliminando una categoria le attività restano, senza categoria.</p>}
      </div>
    </>
  )
}
