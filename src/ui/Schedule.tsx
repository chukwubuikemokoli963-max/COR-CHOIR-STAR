import { CalendarDays, Clock, MapPin } from 'lucide-react'
import type { ProgrammeItem, ScheduleItem } from '../services/contracts'
import './schedule.css'

const zone = { timeZone: 'Africa/Lagos' }
const day = new Intl.DateTimeFormat('en-NG', { ...zone, dateStyle: 'full' })
const clock = new Intl.DateTimeFormat('en-NG', { ...zone, timeStyle: 'short', hour12: true })

export function ScheduleHeader({ item }: { item: ScheduleItem & { venue: string; endsAt?: number } }) {
  return <div className="plan-heading">
    <span><CalendarDays aria-hidden size={18} />{day.format(item.startsAt)}</span>
    <h1>{item.title}</h1>
    <time dateTime={new Date(item.startsAt).toISOString()}>
      <Clock aria-hidden size={17} />
      <span>{clock.format(item.startsAt)}{item.endsAt !== undefined && <>
        {' – '}{day.format(item.startsAt) !== day.format(item.endsAt) && day.format(item.endsAt) + ' '}
        {clock.format(item.endsAt)}
      </>} WAT</span>
    </time>
    <p><MapPin aria-hidden size={17} />{item.venue || 'Venue to be confirmed'}</p>
  </div>
}

export function Timeline({ items, start }: { items: ProgrammeItem[]; start: number }) {
  return <ol className="timeline">
    {items.map((item, index) => <li key={index}>
      {item.startsAt === undefined ? <span>{index + 1}</span> : <time dateTime={new Date(item.startsAt).toISOString()}>
        {day.format(start) !== day.format(item.startsAt) && <span>{day.format(item.startsAt)} </span>}
        {clock.format(item.startsAt)}
      </time>}
      <strong>{item.title}</strong>
    </li>)}
  </ol>
}
