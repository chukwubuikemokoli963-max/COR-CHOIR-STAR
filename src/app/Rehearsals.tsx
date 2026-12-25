import { useCallback, useRef, useState } from 'react'
import { ArrowUpRight, CalendarDays, ChevronDown, Music2 } from 'lucide-react'
import { Link } from 'react-router'
import type { Period, Rehearsal, RehearsalCursor, RehearsalService } from '../services/contracts'
import { Pagination } from '../ui/ListControls'
import { Resource } from '../ui/Resource'
import { flags, rehearsalLink, songPath } from './registry'
import { CalendarRow, PeriodTabs } from '../ui/CalendarList'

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

  return <section className="calendar-list">
    <h1 ref={heading} tabIndex={-1}>Rehearsals</h1>
    <PeriodTabs label="Rehearsal dates" period={period} change={option => {
      move([])
      setNow(Date.now())
      select(option)
    }} />
    <Resource key={period + history.length} load={load} label="rehearsals">{({ items, next }) => <>
      {items.length ? <ol aria-label={period + ' rehearsals'}>
        {items.map(item => <CalendarRow key={item.id} item={item} to={rehearsalLink(item.id)}>
          <LinkedMusic item={item} service={service} />
        </CalendarRow>)}
      </ol> : <div className="calendar-empty">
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
