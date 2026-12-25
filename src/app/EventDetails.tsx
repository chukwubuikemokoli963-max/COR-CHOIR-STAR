import { useCallback, useEffect, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router'
import { ArrowLeft, ArrowUpRight, CalendarPlus, ListMusic, Music2, NotebookText } from 'lucide-react'
import type { EventPlan, EventService } from '../services/contracts'
import { calendarFile } from '../services/calendar'
import { Pagination } from '../ui/ListControls'
import { Resource } from '../ui/Resource'
import { ScheduleHeader, Timeline } from '../ui/Schedule'
import { eventsPath, flags, songPath } from './registry'

function CalendarExport({ event }: { event: EventPlan }) {
  const [url, setUrl] = useState('')
  useEffect(() => {
    const file = new Blob([calendarFile(event)], { type: 'text/calendar;charset=utf-8' })
    const href = URL.createObjectURL(file)
    setUrl(href)
    return () => URL.revokeObjectURL(href)
  }, [event])
  return <a className="plan-action" href={url || undefined} download="cor-choir-event.ics">
    <CalendarPlus size={19} aria-hidden /> Export calendar file (.ics)
  </a>
}

function Repertoire({ ids, service }: { ids: string[]; service: EventService }) {
  const [history, move] = useState<number[]>([])
  const offset = history.at(-1) ?? 0
  const load = useCallback(() => service.music(ids.slice(offset, offset + 10)), [ids, offset, service])
  if (!flags.music) return null
  return <section aria-labelledby="repertoire">
    <h2 id="repertoire"><Music2 size={20} aria-hidden />Repertoire</h2>
    {!ids.length ? <p>No music linked yet.</p> :
      <Resource key={offset} load={load} label="repertoire">{scores => scores.length
        ? scores.map(score => <Link className="plan-link score-link" key={score.id} to={songPath(score.id)}>
          {score.title}<ArrowUpRight size={18} aria-hidden />
        </Link>)
        : <p>No published music on this page.</p>}
      </Resource>}
    {ids.length > 10 && <Pagination history={history} move={move}
      next={offset + 10 < ids.length ? offset + 10 : undefined} />}
  </section>
}

export function EventDetails({ service }: { service: EventService }) {
  const { eventId = '' } = useParams()
  const { search } = useLocation()
  const load = useCallback(() => service.load(eventId), [service, eventId])
  return <article className="plan">
    <Link className="plan-link" to={eventsPath + search}><ArrowLeft size={18} aria-hidden /> Back to events</Link>
    <Resource key={eventId} load={load} label="event details">{event => <>
      <ScheduleHeader item={event} />
      <CalendarExport event={event} />
      <section className="plan-notes">
        <h2><NotebookText size={20} aria-hidden />{event.type ? 'About this ' + event.type.toLowerCase() : 'About this event'}</h2>
        <p>{event.description || 'No description posted.'}</p>
      </section>
      <section aria-labelledby="programme">
        <h2 id="programme"><ListMusic size={20} aria-hidden />Programme</h2>
        {event.programme.length ? <Timeline items={event.programme} start={event.startsAt} />
          : <p>The programme has not been posted yet.</p>}
      </section>
      <Repertoire ids={event.scoreIds} service={service} />
    </>}</Resource>
  </article>
}
