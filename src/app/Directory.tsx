import { useEffect, useRef, useState } from 'react'
import { ListSearch, Pagination } from '../ui/ListControls'
import { ArrowLeft, Mail, Users, X } from 'lucide-react'
import { Link } from 'react-router'
import {
  voices, type DirectoryCursor, type DirectoryFilter, type DirectoryMember,
  type DirectoryPage, type DirectoryService,
} from '../services/contracts'
import { morePath } from './registry'
import './directory.css'

function Contact({ member, service }: { member: DirectoryMember; service: DirectoryService }) {
  const [email, setEmail] = useState('')
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)

  async function toggle() {
    if (email) return setEmail('')
    setFailed(false)
    setBusy(true)
    try {
      setEmail(await service.email(member.uid))
    } catch {
      setFailed(true)
    } finally {
      setBusy(false)
    }
  }

  return <>
    <button className="contact" aria-expanded={!!email} disabled={busy} onClick={toggle}
      aria-label={`${email ? 'Hide' : 'Show'} email for ${member.name}`}>
      {email ? <X size={19} aria-hidden /> : <Mail size={19} aria-hidden />}
    </button>
    {busy && <span role="status">Loading email…</span>}
    {failed && <span role="alert">Email unavailable.</span>}
    {email && <a className="member-email" href={'mailto:' + encodeURIComponent(email).replace('%40', '@')}>{email}</a>}
  </>
}

function initials(name: string) {
  const parts = name.trim().split(/\s+/u)
  return [parts[0], parts.length > 1 ? parts.at(-1) : '']
    .map(part => Array.from(part ?? '')[0]).join('').toUpperCase()
}

const initial: DirectoryFilter = { prefix: '', voice: '' }

export function Directory({ service, admin }: { service: DirectoryService; admin: boolean }) {
  const [filter, setFilter] = useState(initial)
  const [history, setHistory] = useState<DirectoryCursor[]>([])
  const [page, setPage] = useState<DirectoryPage | null>()
  const heading = useRef<HTMLHeadingElement>(null)

  function changeFilter(next: DirectoryFilter) {
    setPage(undefined)
    setHistory([])
    setFilter(next)
  }

  function move(next: DirectoryCursor[]) {
    heading.current?.focus()
    setPage(undefined)
    setHistory(next)
  }

  useEffect(() => {
    let current = true
    const timer = setTimeout(() => {
      service.page(filter, history.at(-1)).then(result => {
        if (current) setPage(result)
      }).catch(() => {
        if (current) setPage(null)
      })
    }, filter.prefix && !history.length ? 300 : 0)
    return () => {
      current = false
      clearTimeout(timer)
    }
  }, [filter, history, service])

  const next = page?.next
  const filtered = filter.prefix || filter.voice
  return <section className="directory">
    <Link className="up" to={morePath}><ArrowLeft size={17} aria-hidden /> More</Link>
    <h1 ref={heading} tabIndex={-1}>Members</h1>
    <ListSearch label="Search members" placeholder="Search by the start of a name"
      value={filter.prefix} change={prefix => changeFilter({ ...filter, prefix })} />
    <div className="part-filter" role="group" aria-label="Voice part">
      {(['', ...voices] as const).map(voice =>
        <button key={voice} aria-pressed={filter.voice === voice}
          onClick={() => { if (voice !== filter.voice) changeFilter({ ...filter, voice }) }}>
          {voice || 'All'}
        </button>)}
    </div>
    {page === undefined ? <p role="status">Loading members…</p>
      : page === null ? <div role="alert">Could not load the directory. <button onClick={() => move([...history])}>Retry</button></div>
      : page.members.length === 0 ? <div className="directory-empty">
        <Users size={34} aria-hidden />
        <p role="status">{history.length ? 'No more members.' : filtered ? 'No matching members.' : 'No members have joined the directory yet.'}</p>
        {history.length ? <button onClick={() => move([])}>First page</button>
          : filtered && <button onClick={() => changeFilter(initial)}>Clear filters</button>}
      </div> : <>
        <ul aria-label="Members">
          {page.members.map(member => <li key={member.uid}>
            <span className="monogram" aria-hidden>{initials(member.name)}</span>
            <div><strong>{member.name}</strong><span className="part">{member.voice}</span></div>
            {(admin || service.isSelf(member.uid)) && <Contact member={member} service={service} />}
          </li>)}
        </ul>
        <Pagination history={history} next={next} move={move} />
      </>}
  </section>
}
