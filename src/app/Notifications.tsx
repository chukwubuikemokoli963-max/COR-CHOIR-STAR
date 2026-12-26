import { useState } from 'react'
import { ArrowLeft, Bell, CalendarDays, Check, Circle, Megaphone, MicVocal, RefreshCw, SlidersHorizontal } from 'lucide-react'
import { Link, useSearchParams } from 'react-router'
import { topics, type Inbox, type InboxItem, type NotificationService } from '../services/contracts'
import { Resource } from '../ui/Resource'
import { announcementLink, eventLink, morePath, rehearsalLink } from './registry'
import './notifications.css'

const sources = {
  announcements: { label: 'Announcements', path: announcementLink, icon: Megaphone },
  rehearsals: { label: 'Rehearsals', path: rehearsalLink, icon: MicVocal },
  events: { label: 'Events', path: eventLink, icon: CalendarDays },
}
const date = new Intl.DateTimeFormat('en-NG', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Africa/Lagos' })

function Centre({ inbox, service, refresh }: { inbox: Inbox; service: NotificationService; refresh: () => void }) {
  const [items, setItems] = useState(inbox.items)
  const [preferences, setPreferences] = useState(inbox.preferences)
  const [params, setParams] = useSearchParams()
  const editing = params.get('preferences') === '1'
  function toggle(open: boolean) {
    setParams(open ? { preferences: '1' } : {}, { replace: true })
  }
  const [onlyUnread, filter] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const unread = items.filter(item => !item.read).length
  const visible = onlyUnread ? items.filter(item => !item.read) : items

  async function save() {
    setBusy(true)
    setError('')
    try {
      await service.savePreferences(preferences)
      toggle(false)
      refresh()
    } catch {
      setError('Could not save preferences. Try again.')
      setBusy(false)
    }
  }

  async function mark(item: InboxItem) {
    if (busy) return
    setBusy(true)
    setError('')
    try {
      await service.markRead(item.id, !item.read)
      setItems(current => current.map(row => row.id === item.id ? { ...row, read: !item.read } : row))
    } catch {
      setError('Could not update read status. Try again.')
    } finally {
      setBusy(false)
    }
  }

  return <>
    <div className="inbox-bar">
      <span role="status">{unread} unread</span>
      <button aria-expanded={editing} onClick={() => toggle(!editing)} disabled={busy}>
        <SlidersHorizontal size={17} aria-hidden />Preferences
      </button>
      <button aria-label="Refresh notifications" onClick={refresh} disabled={busy || editing}>
        <RefreshCw size={17} aria-hidden />
      </button>
    </div>
    {editing && <fieldset className="preferences" disabled={busy}>
      <legend>Show in my notification centre</legend>
      {topics.map(topic => <label key={topic}>
        <input type="checkbox" checked={preferences[topic]}
          onChange={event => setPreferences({ ...preferences, [topic]: event.target.checked })} />
        {sources[topic].label}
      </label>)}
      <button className="board-action" onClick={save}>Save preferences</button>
    </fieldset>}
    {error && <p role="alert">{error}</p>}
    <div className="inbox-filter" role="group" aria-label="Filter notifications">
      <button aria-pressed={!onlyUnread} onClick={() => filter(false)}>All</button>
      <button aria-pressed={onlyUnread} onClick={() => filter(true)}>Unread</button>
    </div>
    <p className="inbox-help">Up to five recent announcements and five upcoming dates per enabled category.</p>
    {!visible.length && <p role="status">{onlyUnread ? 'No unread notifications.' : 'No notifications to show.'}</p>}
    {topics.map(topic => {
      const rows = visible.filter(item => item.topic === topic)
      const { label, path, icon: Icon } = sources[topic]
      if (!rows.length) return null
      return <section key={topic}>
        <h2><Icon size={19} aria-hidden />{label}</h2>
        <ul aria-label={label}>
          {rows.map(item => <li key={item.id} className={item.read ? 'seen' : 'unseen'}>
            <Link to={path(item.sourceId)} onClick={() => { if (!item.read) void mark(item) }}>
              <strong>{item.title}</strong>
              <time dateTime={new Date(item.time).toISOString()}>{date.format(item.time)} WAT</time>
            </Link>
            <button disabled={busy} onClick={() => void mark(item)}
              aria-label={(item.read ? 'Read · Mark unread' : 'Unread · Mark read') + ' · ' + item.title}>
              {item.read ? <Check size={17} aria-hidden /> : <Circle fill="currentColor" size={10} aria-hidden />}
              {item.read ? 'Read' : 'Unread'}
            </button>
          </li>)}
        </ul>
      </section>
    })}
  </>
}

export function Notifications({ service }: { service: NotificationService }) {
  const [revision, reload] = useState(0)
  return <div className="board inbox">
    <Link className="board-link" to={morePath}><ArrowLeft size={17} aria-hidden />More</Link>
    <h1><Bell size={26} aria-hidden />Notifications</h1>
    <Resource key={revision} label="notifications" load={service.load}>{inbox =>
      <Centre inbox={inbox} service={service} refresh={() => reload(revision + 1)} />}
    </Resource>
  </div>
}
