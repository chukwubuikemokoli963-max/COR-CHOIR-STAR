import { useCallback, useRef, useState } from 'react'
import { ArrowUpRight, CalendarDays, ChevronDown, MapPin, Music2 } from 'lucide-react'
import { Link } from 'react-router'
import type { Period, Rehearsal, RehearsalCursor, RehearsalService } from '../services/contracts'
import { Pagination } from '../ui/ListControls'
import { Resource } from '../ui/Resource'
import { flags, rehearsalLink, songPath } from './registry'
import './rehearsals.css'

const zone = { timeZone: 'Africa/Lagos' }
const month = new Intl.DateTimeFormat('en-NG', { ...zone, month: 'short' })
const day = new Intl.DateTimeFormat('en-NG', { ...zone, day: '2-digit' })
const date = new Intl.DateTimeFormat('en-NG', { ...zone, dateStyle: 'full', timeStyle: 'short', hour12: true })

function LinkedMusic({ item, service }: { item: Rehearsal; service: RehearsalService }) {
  const [open, setOpen] = useState(false)
  const [history, move] = useState<number[]>([])
  const offset = history.at(-1) ?? 0
  const ids = item.scoreIds
  const load = useCallback(() => service.music(ids.slice(offset, offset + 10)), [ids, offset, service])
  if (!flags.music) return null
  if (!ids.length) return <span className="no-music">No music linked yet</span>
  return <>
    <button className="show-music" aria-expanded={open} onClick={() => setOpen(!open)}>
      <Music2 size={17} aria-hidden /> Linked music <ChevronDown size={17} aria-hidden />
    </button>
    {open && <Resource key={offset} load={load} label="linked music">{songs => <>
      {songs.length ? songs.map(song => <Link key={song.id} to={songPath(song.id)}>
        {song.title} <ArrowUpRight size={17} aria-hidden />
      </Link>) : <p>No published music on this page.</p>}
      {ids.length > 10 && <Pagination history={history} move={move}
        next={offset + 10 < ids.length ? offset + 10 : undefined} />}
    </>}</Resource>}
  </>
}

export function Rehearsals({ service }: { service: RehearsalService }) {
  const [period, select] = useState<Period>('Upcoming')
  const [now, setNow] = useState(Date.now)
  const [history, move] = useState<RehearsalCursor[]>([])
  const heading = useRef<HTMLHeadingElement>(null)
  const load = useCallback(() => service.page(period, now, history.at(-1)), [period, now, history, service])

  return <section className="rehearsals">
    <h1 ref={heading} tabIndex={-1}>Rehearsals</h1>
    <div className="period" role="group" aria-label="Rehearsal dates">
      {(['Upcoming', 'Past'] as const).map(option =>
        <button key={option} aria-pressed={period === option} onClick={() => {
          if (option === period) return
          move([])
          setNow(Date.now())
          select(option)
        }}>{option}</button>)}
    </div>
    <Resource key={period + history.length} load={load} label="rehearsals">{({ items, next }) => <>
      {items.length ? <ol aria-label={period + ' rehearsals'}>
        {items.map(item => <li key={item.id}>
          <div className="date-stamp" aria-hidden="true">
            {month.format(item.startsAt)}
            <b>{day.format(item.startsAt)}</b>
          </div>
          <div>
            <h2><Link to={rehearsalLink(item.id)}>{item.title} <ArrowUpRight size={16} aria-hidden /></Link></h2>
            <time dateTime={new Date(item.startsAt).toISOString()}>{date.format(item.startsAt)} WAT</time>
            <p className="venue"><MapPin size={16} aria-hidden />{item.venue || 'Venue to be confirmed'}</p>
            <LinkedMusic item={item} service={service} />
          </div>
        </li>)}
      </ol> : <div className="no-rehearsals">
        <CalendarDays size={34} aria-hidden />
        <p role="status">{history.length ? 'No more rehearsals.' : period === 'Upcoming'
          ? 'No upcoming rehearsals posted.' : 'No past rehearsals recorded.'}</p>
      </div>}
      {(next || history.length > 0) && <Pagination history={history} next={next} move={cursors => {
        heading.current?.focus()
        move(cursors)
      }} />}
    </>}</Resource>
  </section>
}
