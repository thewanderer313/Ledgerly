import { describe, it, expect } from 'vitest'
import { defaultDueMonthsFor, isValidDueMonths, ALL_MONTHS } from '@/lib/cadence'

describe('defaultDueMonthsFor', () => {
  it('returns all 12 months for monthly', () => {
    expect(defaultDueMonthsFor('monthly')).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12])
  })

  it('returns 4 evenly-spaced months for quarterly', () => {
    expect(defaultDueMonthsFor('quarterly')).toEqual([3, 6, 9, 12])
  })

  it('returns 2 months 6 apart for semi_annual', () => {
    expect(defaultDueMonthsFor('semi_annual')).toEqual([6, 12])
  })

  it('returns one month for annual', () => {
    expect(defaultDueMonthsFor('annual')).toEqual([12])
  })

  it('returns an empty array for custom (user must pick)', () => {
    expect(defaultDueMonthsFor('custom')).toEqual([])
  })
})

describe('isValidDueMonths', () => {
  it('accepts a non-empty array of valid months', () => {
    expect(isValidDueMonths([1, 6, 12])).toBe(true)
  })

  it('rejects an empty array', () => {
    expect(isValidDueMonths([])).toBe(false)
  })

  it('rejects months out of range', () => {
    expect(isValidDueMonths([0, 5])).toBe(false)
    expect(isValidDueMonths([5, 13])).toBe(false)
  })

  it('rejects duplicates', () => {
    expect(isValidDueMonths([3, 3, 9])).toBe(false)
  })
})

describe('ALL_MONTHS', () => {
  it('lists all 12 months in order', () => {
    expect(ALL_MONTHS).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12])
  })
})
