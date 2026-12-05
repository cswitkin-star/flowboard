import { describe, expect, it } from 'vitest'
import { formatCreated, formatDueDate } from './format'

describe('format', () => {
  it('formats a due date as local, without a UTC off-by-one', () => {
    const expected = new Date(2026, 11, 5).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
    expect(formatDueDate('2026-12-05')).toBe(expected)
  })
  it('returns an empty string for no due date', () => {
    expect(formatDueDate('')).toBe('')
  })
  it('formats created timestamps with a year', () => {
    expect(formatCreated('2026-06-15T12:00:00Z')).toMatch(/2026/)
  })
})
