import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { Task } from './types'
import { useTasks, type DeletedCategory, type DeletedTask } from './hooks/useTasks'
import { useSelectedDate } from './hooks/useSelectedDate'
import { DayHeader } from './components/DayHeader'
import { ProgressBar } from './components/ProgressBar'
import { TaskSection } from './components/TaskSection'
import { AddButton } from './components/AddButton'
import { TaskSheet, type SheetHandle, type SheetMode } from './components/TaskSheet'
import { CategorySheet } from './components/CategorySheet'
import { Toast } from './components/Toast'
import { buildView } from './lib/view'
import { buildRecover } from './lib/recover'
import { RecoverSection } from './components/RecoverSection'
import { dayEntries } from './supplements/schedule'
import { labels as supplementLabels } from './supplements/identity'
import { useSupplements } from './supplements/useSupplements'
import { useSupplementsPage } from './supplements/useSupplementsPage'
import { useBackSync } from './supplements/useBackLayer'
import { SupplementsEntry } from './supplements/components/SupplementsEntry'
import { SupplementsPage } from './supplements/components/SupplementsPage'
import { useAppearance } from './theme/useAppearance'
import { AppearanceSheet } from './theme/AppearanceSheet'

type Undo = { kind: 'task'; data: DeletedTask } | { kind: 'category'; data: DeletedCategory }

export default function App() {
  const {
    tasks,
    categories,
    ensureDay,
    add,
    edit,
    toggle,
    remove,
    restore,
    addCategory,
    renameCategory,
    setCollapsed,
    removeCategory,
    restoreCategory,
  } = useTasks()
  const { today, selected, setSelected, shift, goToday } = useSelectedDate()
  // Supplementi: stato, dati e pagina separati dalle attività
  const supplements = useSupplements()
  const supplementsPage = useSupplementsPage()
  useBackSync()
  // Tema e grana: preferenze di interfaccia, separate dai dati
  const { appearance, update: setAppearance } = useAppearance()
  const [appearanceOpen, setAppearanceOpen] = useState(false)
  // gli integratori seguono il giorno consultato, per recuperare una registrazione dimenticata
  const daySupplements = useMemo(() => dayEntries(supplements.data, selected, today), [supplements.data, selected, today])
  const [sheet, setSheet] = useState<SheetMode>(null)
  const [catSheet, setCatSheet] = useState(false)
  const [undo, setUndo] = useState<Undo | null>(null)
  const sheetRef = useRef<SheetHandle>(null)

  const dayTasks = useMemo(() => tasks.filter((t) => t.date === selected), [tasks, selected])
  const doneCount = useMemo(() => dayTasks.filter((t) => t.completed).length, [dayTasks])
  const view = useMemo(() => buildView(dayTasks, categories), [dayTasks, categories])
  // "Da recuperare": calcolata al volo dai dati salvati, visibile solo nella giornata di oggi
  const recover = useMemo(() => (selected === today ? buildRecover(tasks, today) : []), [tasks, selected, today])

  // Genera le abitudini di "Pratica" per oggi e per i giorni futuri consultati.
  // I giorni passati non vengono mai toccati. Idempotente: nessun duplicato.
  useEffect(() => {
    if (selected >= today) ensureDay(selected)
  }, [selected, today, ensureDay])

  const openAdd = () => {
    sheetRef.current?.focus()
    setSheet({ type: 'add' })
  }
  const openEdit = useCallback((task: Task) => {
    if (task.habit) return // le abitudini sono protette
    sheetRef.current?.focus()
    setSheet({ type: 'edit', task })
  }, [])
  const closeSheet = useCallback(() => setSheet(null), [])
  const closeCatSheet = useCallback(() => setCatSheet(false), [])
  const dismissUndo = useCallback(() => setUndo(null), [])
  const closeAppearance = useCallback(() => setAppearanceOpen(false), [])
  const toggleCollapsed = useCallback(
    (id: string, collapsed: boolean) => setCollapsed(id, collapsed),
    [setCollapsed],
  )

  // Se l'attività finisce in una categoria compressa, la espande perché resti visibile
  const reveal = (categoryId: string | null) => {
    if (categoryId && categories.find((c) => c.id === categoryId)?.collapsed) {
      setCollapsed(categoryId, false)
    }
  }

  const handleDelete = (id: string) => {
    const deleted = remove(id)
    setSheet(null)
    if (deleted) setUndo({ kind: 'task', data: deleted })
  }

  const handleDeleteCategory = (id: string) => {
    const deleted = removeCategory(id)
    if (deleted) setUndo({ kind: 'category', data: deleted })
  }

  const handleUndo = () => {
    if (!undo) return
    if (undo.kind === 'task') restore(undo.data)
    else restoreCategory(undo.data)
    setUndo(null)
  }

  const sectionProps = {
    onToggle: toggle,
    onEdit: openEdit,
    onToggleCollapsed: toggleCollapsed,
  }

  if (supplementsPage.open) {
    return (
      <div className="app">
        <SupplementsPage store={supplements} date={selected} today={today} onBack={supplementsPage.back} />
      </div>
    )
  }

  return (
    <div className="app">
      <DayHeader
        date={selected}
        today={today}
        done={doneCount}
        total={dayTasks.length}
        onShift={shift}
        onPick={setSelected}
        onToday={goToday}
      />
      {dayTasks.length > 0 && <ProgressBar done={doneCount} total={dayTasks.length} />}
      <main>
        <SupplementsEntry
          entries={daySupplements}
          date={selected}
          today={today}
          labels={supplementLabels(supplements.data.supplements)}
          configured={supplements.data.supplements.some((s) => !s.deletedOn)}
          onOpen={supplementsPage.show}
        />
        <RecoverSection days={recover} today={today} onToggle={toggle} onEdit={openEdit} />
        <TaskSection
          title="Da fare"
          count={view.pendingCount}
          section={view.todo}
          empty="Niente da fare per questo giorno."
          action={
            <button className="link-btn" onClick={() => setCatSheet(true)}>
              Categorie
            </button>
          }
          {...sectionProps}
        />
        {view.doneSectionCount > 0 && (
          <TaskSection title="Completate" count={view.doneSectionCount} section={view.done} quiet {...sectionProps} />
        )}
        <footer className="app-footer">
          <button className="link-btn" onClick={() => setAppearanceOpen(true)}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="12" cy="12" r="9" />
              <path d="M12 3v18a9 9 0 0 0 0-18z" fill="currentColor" />
            </svg>
            Aspetto
          </button>
        </footer>
      </main>
      <AddButton onClick={openAdd} />
      <TaskSheet
        ref={sheetRef}
        mode={sheet}
        categories={categories}
        onAdd={(title, categoryId) => {
          add(title, selected, categoryId)
          reveal(categoryId)
        }}
        onSave={(id, title, categoryId) => {
          edit(id, title, categoryId)
          reveal(categoryId)
        }}
        onDelete={handleDelete}
        onCreateCategory={addCategory}
        onClose={closeSheet}
      />
      <CategorySheet
        open={catSheet}
        categories={categories}
        onAdd={(name) => addCategory(name)}
        onRename={renameCategory}
        onDelete={handleDeleteCategory}
        onClose={closeCatSheet}
      />
      {appearanceOpen && (
        <AppearanceSheet appearance={appearance} onChange={setAppearance} onClose={closeAppearance} />
      )}
      {undo && (
        <Toast
          message={undo.kind === 'task' ? 'Attività eliminata' : 'Categoria eliminata'}
          actionLabel="Annulla"
          onAction={handleUndo}
          onDismiss={dismissUndo}
        />
      )}
    </div>
  )
}
