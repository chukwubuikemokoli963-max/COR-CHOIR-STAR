import { Link } from 'react-router'
import { ArrowUpRight, BookOpen, CalendarDays, MapPin, Megaphone, Music2, Users } from 'lucide-react'
import type { Dashboard, DashboardService } from '../services/contracts'
import { Resource } from '../ui/Resource'
import { announcementsRoute, flags, directoryRoute, navigation, profileRoute } from './registry'
import './home.css'

const formatDate = new Intl.DateTimeFormat('en-NG', {
  timeZone: 'Africa/Lagos', weekday: 'short', day: 'numeric', month: 'short',
  hour: 'numeric', minute: '2-digit', hour12: true,
})

function Overview({ data }: { data: Dashboard | null }) {
  const rehearsal = data?.rehearsal
  const notice = data?.announcement
  const scripture = data?.scripture ?? {
    reference: 'Psalm 100:1 · KJV', verse: 'Make a joyful noise unto the LORD, all ye lands.',
  }
  const stats = [
    { label: 'Active members', count: data?.activeMembers, path: directoryRoute.path, icon: Users },
    { label: 'Scores', count: data?.scores, path: '/music', icon: Music2 },
    { label: 'Upcoming events', count: data?.upcomingEvents, path: '/events', icon: CalendarDays },
  ]
  return <>
    <Link to="/rehearsals" className="banner next-practice">
      <div className="site"><span />Next rehearsal</div>
      {rehearsal && rehearsal.startsAt > Date.now() ? <>
        <h2>{rehearsal.title}</h2>
        <time dateTime={new Date(rehearsal.startsAt).toISOString()}>{formatDate.format(rehearsal.startsAt)} WAT</time>
        <p><MapPin size={16} aria-hidden /> {rehearsal.venue}</p>
      </> : <h2>No upcoming rehearsal posted</h2>}
    </Link>
    <div className="stats">
      {stats.map(({ label, count, path, icon: Icon }) => <Link key={path} to={path}>
        <Icon size={23} aria-hidden /><strong>{count ?? '—'}</strong>{label}
      </Link>)}
    </div>
    <p className="freshness">{data ? 'Updated ' + formatDate.format(data.refreshedAt) + ' WAT' : 'Choir counts are not yet available.'}</p>
    <section aria-labelledby="shortcuts">
      <h2 id="shortcuts">Quick access</h2>
      <div className="shortcuts">
        {navigation.filter(item => item.shortcut).map(({ label, icon: Icon, path }) =>
          <Link className="shortcut" to={path} key={path}>
            <span className="symbol"><Icon size={23} strokeWidth={1.6} aria-hidden /></span>
            {label}<ArrowUpRight className="arrow" size={18} aria-hidden />
          </Link>
        )}
      </div>
    </section>
    <div className="updates">
      <section>
        <h2><Megaphone size={20} aria-hidden />Announcement</h2>
        {notice && <strong>{notice.title}</strong>}
        <p>{notice?.body ?? 'No announcement has been posted.'}</p>
        {flags.more && <Link className="board-link" to={announcementsRoute.path}>All announcements <ArrowUpRight size={16} aria-hidden /></Link>}
      </section>
      <section>
        <h2><BookOpen size={20} aria-hidden />Scripture</h2>
        <blockquote>{scripture.verse}</blockquote>
        <cite>{scripture.reference}</cite>
      </section>
    </div>
  </>
}

export function Home({ service }: { service: DashboardService }) {
  return <div className="dashboard">
    <div className="home-title">
      <div><span>UNIZIK Permanent Site</span><h1>Chapel of Redemption Choir</h1></div>
      <Link to={profileRoute.path}>My profile <ArrowUpRight size={16} aria-hidden /></Link>
    </div>
    <Resource load={service.load} label="choir updates">{data => <Overview data={data} />}</Resource>
  </div>
}
