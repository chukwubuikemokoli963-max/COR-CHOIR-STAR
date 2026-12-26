import { useCallback, useRef, useState } from 'react'
import { CalendarDays, X } from 'lucide-react'
import { eventLink } from './registry'
import { useLocation, useSearchParams } from 'react-router'
import { eventTypes, type EventCursor, type EventFilter, type EventService } from '../services/contracts'
import { CalendarRow, PeriodTabs } from '../ui/CalendarList'
import { Pagination } from '../ui/ListControls'
import { Resource } from '../ui/Resource'

function EventResults({ service, filter }: { service: EventService; filter: EventFilter }) {
  const { search } = useLocation()
  const [now] = useState(Date.now)
  const [history, move] = useState<EventCursor[]>([])
  const top = useRef<HTMLDivElement>(null)
  const load = useCallback(() => service.page(filter, now, history.at(-1)), [service, filter, history, now])
  return <div ref={top} tabIndex={-1}>
    <Resource key={history.length} load={load} label="events">{({ items, next }) => <>
      {items.length ? <ol aria-label={filter.period + ' events'}>
        {items.map(item => <CalendarRow key={item.id} item={item} to={eventLink(item.id) + search} />)}
      </ol> : <div className="calendar-empty">
        <CalendarDays size={34} aria-hidden />
        <p role="status">{history.length ? 'No more events.' : filter.type || filter.month
          ? 'No events match these filters.' : 'No ' + filter.period.toLowerCase() + ' events posted.'}</p>
      </div>}
      {(next || history.length > 0) && <Pagination history={history} next={next} move={cursors => {
        top.current?.focus()
        move(cursors)
      }} />}
    </>}</Resource>
  </div>
}

export function Events({ service }: { service: EventService }) {
  const [params, setParams] = useSearchParams()
  const period = params.get('period') === 'Past' ? 'Past' : 'Upcoming'
  const type = eventTypes.find(value => value === params.get('type')) ?? ''
  const raw = params.get('month') || ''
  const month = /^\d{4}-(0[1-9]|1[0-2])$/.test(raw) && raw >= '1970-01' ? raw : ''
  const filter: EventFilter = { period, type, month }
  function update(change: Partial<EventFilter>) {
    const next = { ...filter, ...change }
    setParams(Object.fromEntries(Object.entries(next).filter(([, value]) => value && value !== 'Upcoming')), { replace: true })
  }
  return <section className="calendar-list">
    <h1>Events</h1>
    <PeriodTabs period={period} label="Event dates" change={period => update({ period })} />
    <div className="event-filters">
      <label>Event type
        <select value={type} onChange={e => update({ type: eventTypes.find(t => t === e.target.value) ?? '' })}>
          <option value="">All types</option>
          {eventTypes.map(option => <option key={option}>{option}</option>)}
        </select>
      </label>
      <label>Month
        <input type="month" min="1970-01" max="9999-12" placeholder="YYYY-MM"
          pattern="[0-9]{4}-(0[1-9]|1[0-2])" key={month} defaultValue={month}
          onChange={e => { if (e.target.validity.valid) update({ month: e.target.value }) }} />
      </label>
    </div>
    {(type || month) && <button className="reset-events" onClick={() => update({ type: '', month: '' })}>
      <X size={16} aria-hidden /> Clear filters
    </button>}
    <EventResults key={params.toString()} service={service} filter={filter} />
  </section>
}
