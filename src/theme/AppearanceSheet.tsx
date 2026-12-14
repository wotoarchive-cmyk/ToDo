import { useEffect, useRef } from 'react'
import { useBackLayer } from '../supplements/useBackLayer'
import type { Appearance, Theme } from './preferences'

interface Props {
  appearance: Appearance
  onChange: (patch: Partial<Appearance>) => void
  onClose: () => void
}

const THEMES: ReadonlyArray<{ value: Theme; label: string }> = [
  { value: 'dark', label: 'Dark' },
  { value: 'light', label: 'Light' },
]

export function AppearanceSheet({ appearance, onChange, onClose }: Props) {
  // Indietro di Android chiude il pannello
  useBackLayer(true, onClose)

  const title = useRef<HTMLSpanElement>(null)
  useEffect(() => title.current?.focus(), [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <>
      <div className="backdrop open" onClick={onClose} />
      <div className="sheet open appearance-sheet" role="dialog" aria-label="Appearance">
        <div className="sheet-head">
          <span ref={title} tabIndex={-1}>
            Appearance
          </span>
          <button type="button" className="text-btn" onClick={onClose}>
            Done
          </button>
        </div>

        <div className="segmented" role="group" aria-label="Theme">
          {THEMES.map((t) => (
            <button
              key={t.value}
              type="button"
              className="segment"
              aria-pressed={appearance.theme === t.value}
              onClick={() => onChange({ theme: t.value })}
            >
              {t.label}
            </button>
          ))}
        </div>

        <label className="switch-row">
          <span>
            Paper grain
            <span className="switch-hint">A subtle texture on the background</span>
          </span>
          <input
            type="checkbox"
            role="switch"
            className="switch"
            checked={appearance.texture}
            onChange={(e) => onChange({ texture: e.target.checked })}
          />
        </label>
      </div>
    </>
  )
}
