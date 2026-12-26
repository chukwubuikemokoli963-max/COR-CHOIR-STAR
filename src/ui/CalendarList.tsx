import type { ReactNode } from 'react'
import { ArrowUpRight, MapPin } from 'lucide-react'
import { Link } from 'react-router'
import type { Period, ScheduleItem } from '../services/contracts'
import './calendar-list.css'

const zone = { timeZone: 'Africa/Lagos' }
const month = new Intl.DateTimeFormat('en-NG', { ...zone, month: 'short' })
const day = new Intl.DateTimeFormat('en-NG', { ...zone, day: '2-digit' })
const date = new Intl.DateTimeFormat('en-NG', { ...zone, dateStyle: 'full', timeStyle: 'short', hour12: true })

export function PeriodTabs({ period, change, label }: {
  period: Period; change: (period: Period) => void; label: string
}) {
  return <div className="period" role="group" aria-label={label}>
    {(['Upcoming', 'Past'] as const).map(option =>
      <button key={option} aria-pressed={period === option} onClick={() => {
        if (option !== period) change(option)
      }}>{option}</button>)}
  </div>
}

export function CalendarRow({ item, to, children }: {
  item: ScheduleItem & { venue: string; type?: string }; to?: string; children?: ReactNode
}) {
  return <li>
    <div className="date-stamp" aria-hidden="true">
      {month.format(item.startsAt)}
      <b>{day.format(item.startsAt)}</b>
    </div>
    <div>
      {item.type && <span className="event-type">{item.type}</span>}
      <h2>{to ? <Link to={to}>{item.title} <ArrowUpRight size={16} aria-hidden /></Link> : item.title}</h2>
      <time dateTime={new Date(item.startsAt).toISOString()}>{date.format(item.startsAt)} WAT</time>
      <p className="venue"><MapPin size={16} aria-hidden />{item.venue || 'Venue to be confirmed'}</p>
      {children}
    </div>
  </li>
}
