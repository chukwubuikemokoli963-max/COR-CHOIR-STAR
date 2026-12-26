import { useCallback, useState, type FormEvent } from 'react'
import { CalendarDays, History, MicVocal, Music2, UserCheck, Users } from 'lucide-react'
import {
  adminAreas, categories, eventTypes, roles, type AccessChange, type AdminArea, type AdminPage,
  type AdminService, type Catalog, type ManagedRecord, type RegistrationService,
} from '../services/contracts'
import { Pagination } from '../ui/ListControls'
import { Resource } from '../ui/Resource'
import { ReviewQueue } from './Registration'
import './admin.css'

const sections = { requests: 'Approvals', ...adminAreas }
const icons = { requests: UserCheck, accountStatus: Users, scores: Music2, rehearsals: MicVocal, events: CalendarDays, adminAudit: History }
const date = new Intl.DateTimeFormat('en-NG', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Africa/Lagos' })
const label = { scores: 'score', rehearsals: 'rehearsal', events: 'event' }
const scopes: Record<string, string> = {
  ...adminAreas, registrations: 'Application', announcements: 'Announcement', announcementBoard: 'Board',
}

type EditorProps = { service: AdminService; cancel: () => void; saved: () => void }

function AccessEditor({ member, service, cancel, saved }: EditorProps & {
  member: Extract<ManagedRecord, { area: 'accountStatus' }>
}) {
  const [role, setRole] = useState(member.role)
  const [status, setStatus] = useState(member.status)
  const [confirming, confirm] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(false)
  async function submit(event: FormEvent) {
    event.preventDefault()
    if (!confirming) return confirm(true)
    setBusy(true)
    try {
      await service.access(member, { role, status })
      saved()
    } catch {
      setError(true)
      setBusy(false)
    }
  }
  return <form onSubmit={submit}>
    <h3>{member.name}</h3>
    <small>{member.id}</small>
    <fieldset disabled={busy || confirming}>
      <label>Role<select value={role} onChange={e => setRole(e.target.value as AccessChange['role'])}>
        {Object.entries(roles).map(([key, name]) => <option key={key} value={key}>{name}</option>)}
      </select></label>
      <label>Account status<select value={status} onChange={e => setStatus(e.target.value as AccessChange['status'])}>
        <option value="active">Active</option><option value="suspended">Suspended</option>
        <option value="deactivated">Deactivated</option>
      </select></label>
    </fieldset>
    {confirming && <p role="status">Change this account to {roles[role]} · {status}?
      {status !== 'active' && ' Access will be blocked and any directory listing removed. Rejoining the directory requires a new opt-in.'}
      {role === 'administrator' && status === 'active' && ' This grants access to all administration tools.'}
    </p>}
    {error && <p role="alert">Change failed. Cancel and refresh before trying again.</p>}
    <div className="review-actions">
      <button type="button" disabled={busy} onClick={cancel}>Cancel</button>
      <button disabled={busy || (role === member.role && status === member.status)}>
        {confirming ? 'Confirm access change' : 'Review change'}
      </button>
    </div>
  </form>
}

function ContentEditor({ area, previous, service, cancel, saved }: EditorProps & {
  area: Catalog; previous?: Extract<ManagedRecord, { area: Catalog }>
}) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const value = (key: string) => String(form.get(key) ?? '').trim()
    const title = value('title')
    const published = form.has('published')
    const startsAt = Date.parse(value('time') + '+01:00')
    if (!title || (area !== 'scores' && (!value('venue') || !Number.isFinite(startsAt)))) {
      return setError('Check the title, venue and time.')
    }
    setBusy(true)
    try {
      await service.save(area, area === 'scores'
        ? { title, published, category: value('category'), composer: value('composer') }
        : { title, published, startsAt, venue: value('venue'), ...(area === 'events' ? { type: value('type') } : {}) },
      previous)
      saved()
    } catch {
      setError('Could not save. Check the date and your access, or refresh to load recent changes.')
      setBusy(false)
    }
  }
  // The datetime-local field is always a Lagos wall time, even on devices abroad.
  const time = previous?.startsAt != null ? new Date(previous.startsAt + 3600000).toISOString().slice(0, 23) : ''
  return <form onSubmit={submit}>
    <h3>{previous ? 'Edit' : 'New'} {label[area]}</h3>
    <fieldset disabled={busy}>
      <label className="wide">Title<input name="title" defaultValue={previous?.title} required maxLength={120} /></label>
      {area === 'scores' ? <>
        <label>Composer<input name="composer" defaultValue={previous?.composer} maxLength={100} /></label>
        <label>Category<select name="category" defaultValue={previous?.category || 'Other'}>
          {categories.map(category => <option key={category}>{category}</option>)}
        </select></label>
      </> : <>
        <label>Starts (WAT)<input name="time" type="datetime-local" required step="any" defaultValue={time} /></label>
        <label>Venue<input name="venue" defaultValue={previous?.venue} required maxLength={160} /></label>
        {area === 'events' && <label>Event type<select name="type" defaultValue={previous?.type || 'Other'}>
          {eventTypes.map(type => <option key={type}>{type}</option>)}
        </select></label>}
      </>}
      <label className="wide"><input name="published" type="checkbox" defaultChecked={previous?.published} />
        Published to active members</label>
    </fieldset>
    {error && <p role="alert">{error}</p>}
    <div className="review-actions">
      <button type="button" disabled={busy} onClick={cancel}>Cancel</button>
      <button disabled={busy}>Save {label[area]}</button>
    </div>
  </form>
}

function Records({ area, service }: { area: AdminArea; service: AdminService }) {
  const [history, move] = useState<Array<() => Promise<AdminPage>>>([])
  const [editing, edit] = useState<ManagedRecord | 'new'>()
  const [revision, reload] = useState(0)
  const [message, announce] = useState('')
  const load = useCallback(() => (history.at(-1)?.() ?? service.page(area)), [history, service, area])
  function refresh(message = '') {
    edit(undefined)
    announce(message)
    reload(revision + 1)
  }
  const props = { service, cancel: () => edit(undefined), saved: () => refresh('Changes saved.') }
  if (editing && editing !== 'new' && editing.area === 'accountStatus') return <AccessEditor {...props} member={editing} />
  if (editing && area !== 'accountStatus' && area !== 'adminAudit') {
    return <ContentEditor {...props} area={area} previous={editing === 'new' || editing.area === 'adminAudit' ? undefined : editing} />
  }
  return <>
    <div className="admin-heading"><h2>{adminAreas[area]}</h2>
      <div className="review-actions">
        <button onClick={() => refresh()}>Refresh</button>
        {area !== 'accountStatus' && area !== 'adminAudit' &&
          <button onClick={() => edit('new')}>New {label[area]}</button>}
      </div>
    </div>
    {message && <p role="status">{message}</p>}
    <Resource key={revision + '-' + history.length} label={adminAreas[area]} load={load}>{({ rows, next }) => <>
      {!rows.length && <p>No records found.</p>}
      <ul>{rows.map(row => <li key={row.id}>
        {row.area === 'adminAudit' ? <div>
          <h3>{scopes[row.scope]} · {row.action}</h3>
          <p>{date.format(row.at)} WAT</p>
          <small>By {row.actor} · Target {row.target}</small>
        </div> : <>
          {row.area === 'accountStatus' ? <div>
            <h3>{row.name}{row.self && ' (you)'}</h3>
            <p>{roles[row.role]} · {row.status}</p><small>{row.id}</small>
          </div> : <div>
            <h3>{row.title || 'Untitled'}</h3>
            <p>{row.published ? 'Published' : 'Draft'} · {row.area === 'scores' ? row.category
              : row.startsAt != null && date.format(row.startsAt) + ' WAT · ' + (row.venue || '')}</p>
            <small>{row.id}</small>
          </div>}
          {!(row.area === 'accountStatus' && row.self) &&
            <button onClick={() => edit(row)} aria-label={'Edit ' + (row.area === 'accountStatus' ? row.id : row.title)}>Edit</button>}
        </>}
      </li>)}</ul>
      {(next || history.length > 0) && <Pagination history={history} move={move} next={next} />}
    </>}</Resource>
  </>
}

export function Admin({ service, registration }: { service: AdminService; registration: RegistrationService }) {
  const [area, select] = useState<keyof typeof sections>('requests')
  return <section className="admin">
    <div className="admin-sections" role="group" aria-label="Administration tools">
      {(Object.keys(sections) as Array<keyof typeof sections>).map(key => {
        const Icon = icons[key]
        return <button key={key} aria-pressed={area === key} onClick={() => select(key)}>
          <Icon size={18} aria-hidden />{sections[key]}
        </button>
      })}
    </div>
    {area === 'requests' ? <ReviewQueue service={registration} />
      : <section className="review"><Records key={area} service={service} area={area} /></section>}
  </section>
}
