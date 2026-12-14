import { useCallback, useEffect, useLayoutEffect, useState } from 'react'
import { syncNativeTheme } from './nativeTheme'
import { applyAppearance, loadAppearance, saveAppearance, type Appearance } from './preferences'

export function useAppearance() {
  const [appearance, setAppearance] = useState(loadAppearance)

  useLayoutEffect(() => applyAppearance(appearance), [appearance])
  useEffect(() => {
    void syncNativeTheme(appearance.theme)
  }, [appearance.theme])

  const update = useCallback(
    (patch: Partial<Appearance>) => {
      const next = { ...appearance, ...patch }
      saveAppearance(next)
      setAppearance(next)
    },
    [appearance],
  )

  return { appearance, update }
}
