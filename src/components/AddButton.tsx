export function AddButton({ onClick }: { onClick: () => void }) {
  return (
    <button className="fab" aria-label="Nuova attività" onClick={onClick}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
    </button>
  )
}
