import type { EventPlan } from './contracts'

function timestamp(value: number) {
  return new Date(value).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z')
}

function escapeText(value: string) {
  return value.replace(/\\/g, '\\\\').replace(/\r\n?|\n/g, '\\n')
    .replace(/[;,]/g, character => '\\' + character)
    .split('').filter(character => character >= ' ' && character !== '\x7f').join('')
}

// RFC 5545 lines fold at 75 octets, including the continuation space.
function fold(line: string) {
  const encoder = new TextEncoder()
  let output = ''
  let size = 0
  for (const character of line) {
    const bytes = encoder.encode(character).length
    if (size + bytes > 75) {
      output += '\r\n '
      size = 1
    }
    output += character
    size += bytes
  }
  return output
}

export function calendarFile(event: EventPlan, now = Date.now()) {
  const lines = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//COR CHOIR//Events//EN', 'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT', 'UID:' + encodeURIComponent(event.id) + '@cor-choir-star.local',
    'DTSTAMP:' + timestamp(now), 'DTSTART:' + timestamp(event.startsAt),
  ]
  if (event.endsAt !== undefined && event.endsAt > event.startsAt) lines.push('DTEND:' + timestamp(event.endsAt))
  lines.push('SUMMARY:' + escapeText(event.title), 'CLASS:PRIVATE')
  if (event.venue) lines.push('LOCATION:' + escapeText(event.venue))
  if (event.description) lines.push('DESCRIPTION:' + escapeText(event.description))
  lines.push('END:VEVENT', 'END:VCALENDAR')
  return lines.map(fold).join('\r\n') + '\r\n'
}
