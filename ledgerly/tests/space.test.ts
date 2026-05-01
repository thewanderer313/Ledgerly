import { describe, it, expect } from 'vitest'
import { parseSpace, DEFAULT_SPACE } from '@/lib/space'

describe('parseSpace', () => {
  it('returns "office" when given "office"', () => {
    expect(parseSpace('office')).toBe('office')
  })

  it('returns "home" when given "home"', () => {
    expect(parseSpace('home')).toBe('home')
  })

  it('returns the default when given undefined', () => {
    expect(parseSpace(undefined)).toBe(DEFAULT_SPACE)
  })

  it('returns the default when given a garbage string', () => {
    expect(parseSpace('garbage')).toBe(DEFAULT_SPACE)
  })

  it('uses "office" as the default', () => {
    expect(DEFAULT_SPACE).toBe('office')
  })
})
