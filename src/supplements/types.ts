/** Modelli degli integratori: del tutto separati dalle attività (src/types.ts) */

export interface ScheduleRule {
  active: boolean
  /** Giorni della settimana come Date.getDay(): 0 = domenica … 6 = sabato */
  weekdays: number[]
  /** "HH:MM" oppure null. Solo per visualizzazione e ordinamento: nessuna notifica */
  time: string | null
  /** Date locali YYYY-MM-DD, estremi compresi */
  startDate: string | null
  endDate: string | null
}

export interface ScheduleVersion extends ScheduleRule {
  /** Primo giorno in cui vale questa versione; resta in vigore fino alla successiva */
  effectiveFrom: string
}

export interface Supplement {
  id: string
  name: string
  /** Colore identificativo "#rrggbb" */
  color: string
  createdAt: number
  updatedAt: number
  /** Eliminazione logica: da questa data non è più in programma, lo storico resta */
  deletedOn: string | null
  /** In ordine crescente di effectiveFrom, mai vuoto */
  schedules: ScheduleVersion[]
}

export interface IntakeRecord {
  supplementId: string
  /** Data locale YYYY-MM-DD a cui si riferisce l'assunzione */
  date: string
  status: 'taken' | 'not_taken'
  /** Quando è stata segnata come presa; null se non presa */
  completedAt: number | null
  updatedAt: number
}

export interface SupplementData {
  supplements: Supplement[]
  records: IntakeRecord[]
}

/** Quello che l'utente compila nel modulo */
export interface SupplementInput extends ScheduleRule {
  name: string
  color: string
}

export const emptySupplements = (): SupplementData => ({ supplements: [], records: [] })
