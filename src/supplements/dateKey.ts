/** Il formato delle date salvate: YYYY-MM-DD */
export const isDateKey = (x: unknown): x is string => typeof x === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x)
