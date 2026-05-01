import type { Cadence } from './types'

export const ALL_MONTHS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] as const

export function defaultDueMonthsFor(cadence: Cadence): number[] {
  switch (cadence) {
    case 'monthly':
      return [...ALL_MONTHS]
    case 'quarterly':
      return [3, 6, 9, 12]
    case 'semi_annual':
      return [6, 12]
    case 'annual':
      return [12]
    case 'custom':
      return []
  }
}

export function isValidDueMonths(months: number[]): boolean {
  if (months.length === 0 || months.length > 12) return false
  if (!months.every((m) => Number.isInteger(m) && m >= 1 && m <= 12)) return false
  if (new Set(months).size !== months.length) return false
  return true
}

export const MONTH_LABELS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
]
