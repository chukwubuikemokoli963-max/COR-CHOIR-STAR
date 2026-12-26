import { expect, it } from 'vitest'
import type { EventPlan } from './contracts'
import { calendarFile } from './calendar'
import { readProgramme } from './schedule'

const event: EventPlan = {
  id: 'Festival 14', title: 'Choir concert', type: 'Concert', venue: 'Chapel, UNIZIK',
  startsAt: Date.UTC(2030, 6, 7, 15), endsAt: Date.UTC(2030, 6, 7, 17),
  description: 'Doors open early.', programme: [], scoreIds: ['private-id'],
}

it('exports a private UTC calendar entry with a stable event UID', () => {
  const file = calendarFile(event, 0)
  expect(file).toContain('UID:Festival%2014@cor-choir-star.local\r\n')
  expect(file).toContain('DTSTAMP:19700101T000000Z\r\nDTSTART:20300707T150000Z\r\nDTEND:20300707T170000Z')
  expect(file).toContain('LOCATION:Chapel\\, UNIZIK')
  expect(file).toContain('CLASS:PRIVATE')
  expect(file).not.toContain('private-id')
  expect(file.endsWith('END:VEVENT\r\nEND:VCALENDAR\r\n')).toBe(true)
  expect(calendarFile({ ...event, endsAt: undefined })).not.toContain('DTEND')
})

it('keeps line breaks and separators inside the exported text', () => {
  const file = calendarFile({ ...event, description: 'A\\B; C,\r\nATTENDEE:test\nEnd' })
  expect(file).toContain('DESCRIPTION:A\\\\B\\; C\\,\\nATTENDEE:test\\nEnd\r\n')
  expect(file).not.toContain('\r\nATTENDEE:')
})

it('folds long Unicode fields without splitting characters', () => {
  const title = 'Ụtụtụ 🎵 '.repeat(23)
  const file = calendarFile({ ...event, title })
  for (const line of file.split('\r\n')) expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75)
  expect(file.replace(/\r\n /g, '')).toContain('SUMMARY:' + title)
})

it('preserves programme order and untimed entries', () => {
  expect(readProgramme(['Welcome', { title: 'Choir', startsAt: 900 }, null, {}]))
    .toEqual([{ title: 'Welcome' }, { title: 'Choir', startsAt: 900 }])
})
