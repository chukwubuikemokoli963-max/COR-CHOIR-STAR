import { expect, it } from 'vitest'
import { eventRange } from './eventDates'

it('uses West Africa Time at a leap month boundary', () => {
  const range = eventRange({ period: 'Past', month: '2024-02' }, Date.UTC(2025, 0))
  expect(range).toEqual({ from: Date.UTC(2024, 0, 31, 23), until: Date.UTC(2024, 1, 29, 23) })
})

it('splits the current month at the same cutoff in both directions', () => {
  const now = Date.UTC(2025, 11, 24)
  const month = '2025-12'
  expect(eventRange({ period: 'Past', month }, now).until).toBe(now)
  expect(eventRange({ period: 'Upcoming', month }, now)).toEqual({ from: now, until: Date.UTC(2025, 11, 31, 23) })
  expect(eventRange({ period: 'Past', month: '' }, now)).toEqual({ from: -Infinity, until: now })
})

it('rejects invalid months and marks future months empty for past events', () => {
  const now = Date.UTC(2025, 2)
  expect(() => eventRange({ period: 'Upcoming', month: '2025-13' }, now)).toThrow()
  const range = eventRange({ period: 'Past', month: '2026-01' }, now)
  expect(range.from).toBeGreaterThan(range.until)
})
