import { useEffect } from 'react'

interface Props {
  message: string
  actionLabel: string
  onAction: () => void
  onDismiss: () => void
}

export function Toast({ message, actionLabel, onAction, onDismiss }: Props) {
  useEffect(() => {
    const t = window.setTimeout(onDismiss, 5000)
    return () => window.clearTimeout(t)
  }, [message, onDismiss])

  return (
    <div className="toast" role="status">
      <span>{message}</span>
      <button onClick={onAction}>{actionLabel}</button>
    </div>
  )
}
