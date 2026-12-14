const pad = (n: number) => String(n).padStart(2, '0')

/** Chiave data locale (mai UTC) nel formato YYYY-MM-DD */
export function toKey(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export function parseKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export const todayKey = (): string => toKey(new Date())

export function addDays(key: string, delta: number): string {
  const d = parseKey(key)
  d.setDate(d.getDate() + delta)
  return toKey(d)
}

const longFmt = new Intl.DateTimeFormat('en-GB', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
})
const weekdayFmt = new Intl.DateTimeFormat('en-GB', { weekday: 'long' })

export const formatLong = (key: string): string => longFmt.format(parseKey(key))

/** "Today", "Yesterday", "Tomorrow" oppure il nome del giorno */
export function dayTitle(key: string, today: string): string {
  if (key === today) return 'Today'
  if (key === addDays(today, -1)) return 'Yesterday'
  if (key === addDays(today, 1)) return 'Tomorrow'
  const w = weekdayFmt.format(parseKey(key))
  return w.charAt(0).toUpperCase() + w.slice(1)
}

const dayMonthFmt = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })

/** Etichetta di un giorno passato: "Yesterday" oppure "Monday 16 November" (con l'anno se diverso) */
export function pastDayLabel(key: string, today: string): string {
  if (key === addDays(today, -1)) return 'Yesterday'
  const s = (key.slice(0, 4) === today.slice(0, 4) ? dayMonthFmt : longFmt).format(parseKey(key))
  return s.charAt(0).toUpperCase() + s.slice(1)
}

/** Millisecondi che mancano alla prossima mezzanotte LOCALE (gestisce anche i cambi ora legale) */
export function msUntilNextMidnight(now: Date = new Date()): number {
  const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1)
  return next.getTime() - now.getTime()
}
