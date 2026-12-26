import { useCallback, useRef, useState, type FormEvent } from 'react'
import { ArrowLeft, ArrowUpRight, Megaphone, Pin, PinOff, Plus } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router'
import type { Announcement, AnnouncementCursor, AnnouncementService } from '../services/contracts'
import { Pagination } from '../ui/ListControls'
import { Resource } from '../ui/Resource'
import { announcementLink, announcementsRoute, morePath } from './registry'
import './board.css'

type Props = { service: AnnouncementService; admin: boolean }
const date = new Intl.DateTimeFormat('en-NG', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Africa/Lagos' })

function NoticeDate({ item, pinned }: { item: Announcement; pinned?: boolean }) {
  return <div className="post-date">
    {pinned && <strong><Pin size={14} aria-hidden /> Pinned</strong>}
    <time dateTime={new Date(item.publishedAt).toISOString()}>{date.format(item.publishedAt)} WAT</time>
  </div>
}

function NoticeRow({ item, pinned }: { item: Announcement; pinned?: boolean }) {
  return <li className={pinned ? 'featured' : ''}>
    <Link to={announcementLink(item.id)}>
      <NoticeDate item={item} pinned={pinned} />
      <h2>{item.title} <ArrowUpRight size={18} aria-hidden /></h2>
      <p>{item.body}</p>
    </Link>
  </li>
}

function Composer({ service }: Pick<Props, 'service'>) {
  const navigate = useNavigate()
  const [open, toggle] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const title = String(form.get('title')).trim()
    const body = String(form.get('body')).trim()
    if (!title || !body) return setError('Enter a title and message.')
    setBusy(true)
    setError('')
    try {
      const id = await service.publish(title, body)
      navigate(announcementLink(id))
    } catch {
      setError('Could not publish. Check your connection and permissions.')
      setBusy(false)
    }
  }
  return <>
    <button className="board-action" aria-expanded={open} disabled={busy}
      onClick={() => { toggle(!open); setError('') }}>
      {!open && <Plus size={17} aria-hidden />}{open ? 'Cancel' : 'New announcement'}
    </button>
    {open && <form onSubmit={submit} className="composer">
      <label>Title<input name="title" maxLength={120} required readOnly={busy} /></label>
      <label>Message<textarea name="body" rows={5} maxLength={4000} required readOnly={busy} /></label>
      <p>All active choir members will see this announcement.</p>
      {error && <p role="alert">{error}</p>}
      <button className="board-action" disabled={busy}>{busy ? 'Publishing…' : 'Publish'}</button>
    </form>}
  </>
}

export function Announcements({ service, admin }: Props) {
  const [history, move] = useState<AnnouncementCursor[]>([])
  const load = useCallback(() => service.page(history.at(-1)), [history, service])
  const heading = useRef<HTMLHeadingElement>(null)
  return <section className="board">
    <Link className="board-link" to={morePath}><ArrowLeft size={17} aria-hidden /> More</Link>
    <h1 ref={heading} tabIndex={-1}>Announcements</h1>
    {admin && <Composer service={service} />}
    <Resource key={history.length} label="announcements" load={load}>{({ items, next, pinned }) => <>
      {items.length || pinned ? <ul aria-label="Announcements">
        {pinned && <NoticeRow item={pinned} pinned />}
        {items.map(item => <NoticeRow item={item} key={item.id} />)}
      </ul> : <p role="status">{history.length ? 'No more announcements.' : 'No announcements yet.'}</p>}
      {(next || history.length > 0) && <Pagination history={history} next={next} move={page => {
        heading.current?.focus()
        move(page)
      }} />}
    </>}</Resource>
  </section>
}

function PinControl({ service, id, pinned, refresh }: Pick<Props, 'service'> & {
  id: string; pinned: boolean; refresh: () => void
}) {
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  async function change() {
    setFailed(false)
    setBusy(true)
    try {
      await service.pin(pinned ? null : id)
      refresh()
    } catch {
      setBusy(false)
      setFailed(true)
    }
  }
  const Icon = pinned ? PinOff : Pin
  return <>
    <button className="board-action" disabled={busy} onClick={change}>
      <Icon size={18} aria-hidden />{pinned ? 'Unpin announcement' : 'Pin to top'}
    </button>
    {!pinned && <p>Pinning replaces the current pinned announcement.</p>}
    {failed && <p role="alert">Could not update the pin. Try again.</p>}
  </>
}

export function AnnouncementDetails({ service, admin }: Props) {
  const { id = '' } = useParams()
  const [revision, refresh] = useState(0)
  const load = useCallback(() => service.load(id), [id, service])
  return <article className="board">
    <Link className="board-link" to={announcementsRoute.path}><ArrowLeft size={17} aria-hidden /> Announcements</Link>
    <Resource key={revision} load={load} label="announcement">{({ item, pinned }) => <>
      <div className="post">
        <Megaphone aria-hidden size={28} />
        <h1>{item.title}</h1>
        <NoticeDate item={item} pinned={pinned} />
        <p>{item.body}</p>
      </div>
      {admin && <PinControl service={service} id={id} pinned={pinned} refresh={() => refresh(revision + 1)} />}
    </>}</Resource>
  </article>
}
