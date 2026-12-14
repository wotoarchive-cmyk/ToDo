import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react'
import type { Category, Task } from '../types'

export type SheetMode = { type: 'add' } | { type: 'edit'; task: Task } | null

export interface SheetHandle {
  /** Da chiamare dentro il gesto di tocco, così Android apre subito la tastiera */
  focus: () => void
}

interface Props {
  mode: SheetMode
  categories: Category[]
  onAdd: (title: string, categoryId: string | null) => void
  onSave: (id: string, title: string, categoryId: string | null) => void
  onDelete: (id: string) => void
  onCreateCategory: (name: string) => string
  onClose: () => void
}

const NONE = ''
const NEW = '__new__'

export const TaskSheet = forwardRef<SheetHandle, Props>(function TaskSheet(
  { mode, categories, onAdd, onSave, onDelete, onCreateCategory, onClose },
  ref,
) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [text, setText] = useState('')
  const [category, setCategory] = useState(NONE)
  const [newName, setNewName] = useState('')
  const open = mode !== null
  const modeType = mode?.type ?? null
  const editId = mode?.type === 'edit' ? mode.task.id : null
  const editTitle = mode?.type === 'edit' ? mode.task.title : ''
  const editCategory = mode?.type === 'edit' ? mode.task.categoryId ?? NONE : NONE

  useImperativeHandle(ref, () => ({ focus: () => inputRef.current?.focus() }), [])

  useEffect(() => {
    if (!modeType) return
    setText(editTitle)
    setCategory(editCategory)
    setNewName('')
    const el = inputRef.current
    if (el) {
      el.focus()
      requestAnimationFrame(() => el.setSelectionRange(editTitle.length, editTitle.length))
    }
    // si riesegue solo quando cambia la modalità o l'attività modificata
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [modeType, editId])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  // se la categoria scelta non esiste più, ricade su "Nessuna categoria"
  const selected = category === NEW || categories.some((c) => c.id === category) ? category : NONE

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const title = text.trim()
    if (!title) return

    let categoryId: string | null = selected === NONE || selected === NEW ? null : selected
    if (selected === NEW && newName.trim()) {
      categoryId = onCreateCategory(newName.trim())
      setCategory(categoryId)
      setNewName('')
    }

    if (mode?.type === 'edit') {
      onSave(mode.task.id, title, categoryId)
      onClose()
    } else {
      onAdd(title, categoryId)
      // resta aperto e con la tastiera attiva per l'attività successiva (stessa categoria)
      setText('')
      inputRef.current?.focus()
    }
  }

  const tab = open ? 0 : -1

  return (
    <>
      <div className={`backdrop${open ? ' open' : ''}`} onClick={onClose} />
      <div className={`sheet${open ? ' open' : ''}`} aria-hidden={!open} role="dialog" aria-label="Attività">
        <form onSubmit={submit}>
          <div className="sheet-head">
            <span>{mode?.type === 'edit' ? 'Modifica attività' : 'Nuova attività'}</span>
            <button type="button" className="text-btn" tabIndex={tab} onClick={onClose}>
              Fine
            </button>
          </div>
          <input
            ref={inputRef}
            className="sheet-input"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Cosa devi fare?"
            enterKeyHint={mode?.type === 'edit' ? 'done' : 'send'}
            autoComplete="off"
            maxLength={200}
            tabIndex={tab}
          />
          <label className="sheet-field">
            <span>Categoria</span>
            <select value={selected} onChange={(e) => setCategory(e.target.value)} tabIndex={tab}>
              <option value={NONE}>Nessuna categoria</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
              <option value={NEW}>+ Nuova categoria…</option>
            </select>
          </label>
          {selected === NEW && (
            <input
              className="sheet-input sheet-input-small"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Nome della nuova categoria"
              enterKeyHint="done"
              autoComplete="off"
              maxLength={40}
              tabIndex={tab}
            />
          )}
          <div className="sheet-actions">
            {mode?.type === 'edit' && (
              <button type="button" className="danger-btn" onClick={() => onDelete(mode.task.id)}>
                Elimina
              </button>
            )}
            <button type="submit" className="primary-btn" tabIndex={tab} disabled={!text.trim()}>
              {mode?.type === 'edit' ? 'Salva' : 'Aggiungi'}
            </button>
          </div>
        </form>
      </div>
    </>
  )
})
