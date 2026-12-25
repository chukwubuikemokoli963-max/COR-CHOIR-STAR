import type { ProgrammeItem, ScheduleItem } from './contracts'

export function validId(value: unknown): value is string {
  return typeof value === 'string' && !!value && !value.includes('/') && value !== '.' && value !== '..'
}

export function readSchedule(value: unknown): ScheduleItem[] {
  if (!Array.isArray(value)) return []
  return value.filter(item => item && typeof item.title === 'string' && item.title.trim()
    && Number.isSafeInteger(item.startsAt) && Math.abs(item.startsAt) <= 8.64e15)
    .sort((a, b) => a.startsAt - b.startsAt)
}

// Preserve programme order, including untimed items.
export function readProgramme(value: unknown): ProgrammeItem[] {
  if (!Array.isArray(value)) return []
  return value.flatMap(entry => {
    const title = typeof entry === 'string' ? entry : entry?.title
    if (typeof title !== 'string' || !title.trim()) return []
    const time = entry.startsAt
    return [{ title, startsAt: Number.isSafeInteger(time) && Math.abs(time) <= 8.64e15 ? time : undefined }]
  })
}
