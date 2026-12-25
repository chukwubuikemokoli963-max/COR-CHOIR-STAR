import type { EventFilter } from './contracts'

// Modern West Africa Time is UTC+1. Use half-open ranges even at local midnight.
export function eventRange({ period, month }: Pick<EventFilter, 'period' | 'month'>, now: number) {
  let from = period === 'Upcoming' ? now : -Infinity
  let until = period === 'Past' ? now : Infinity
  if (month) {
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) throw new Error('Invalid month')
    const year = Number(month.slice(0, 4))
    const index = Number(month.slice(5)) - 1
    if (year < 1970) throw new Error('Invalid year')
    from = Math.max(from, Date.UTC(year, index, 1, -1))
    until = Math.min(until, Date.UTC(year, index + 1, 1, -1))
  }
  return { from, until }
}
