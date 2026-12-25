import type { ScheduleItem } from './contracts'

export function validId(value: unknown): value is string {
  return typeof value === 'string' && !!value && !value.includes('/') && value !== '.' && value !== '..'
}

export function readSchedule(value: unknown): ScheduleItem[] {
  if (!Array.isArray(value)) return []
  return value.filter(item => item && typeof item.title === 'string' && item.title.trim()
    && Number.isSafeInteger(item.startsAt) && Math.abs(item.startsAt) <= 8.64e15)
    .sort((a, b) => a.startsAt - b.startsAt)
}
