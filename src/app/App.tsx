import { createContext, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { Link, matchPath, Navigate, NavLink, Route, Routes, useLocation } from 'react-router'
import { ArrowRight, Bell, Download, Megaphone, Music, UserRound, Users } from 'lucide-react'
import { createServices } from '../services/auth'
import type { Services } from '../services/contracts'
import { ErrorBoundary } from '../ui/ErrorBoundary'
import { AccountStatus, Credentials, SignOut } from './Account'
import { observeSession, redirectFor, type Session } from './session'
import { Announcements, AnnouncementDetails } from './Announcements'
import { Notifications } from './Notifications'
import { Home } from './Home'
import { EventDetails } from './EventDetails'
import { Events } from './Events'
import { RehearsalDetails } from './RehearsalDetails'
import { Rehearsals } from './Rehearsals'
import { Downloads } from './Media'
import { SongDetails } from './SongDetails'
import { Library } from './Library'
import { MyProfile } from './MyProfile'
import { Directory } from './Directory'
import { ChoirProfile, CreateAccount, ReviewQueue } from './Registration'
import { Welcome } from './Welcome'
import { announcementRoute, announcementsRoute, directoryRoute, downloadsRoute, entryRoutes, eventRoute, flags, homePath, morePath, navigation, notificationsRoute, profileRoute, rehearsalRoute, routes, songRoute, type ChoirModule } from './registry'

export const ServiceContext = createContext<Services | null>(null)

function Placeholder({ item }: { item?: ChoirModule }) {
  const Icon = item?.icon
  return <section className="notice">
    {Icon && <Icon aria-hidden size={38} />}
    <h1>{item?.label ?? 'Page not found'}</h1>
    {item && <p>This section is coming soon.</p>}
    <Link to={homePath}>Back to home</Link>
  </section>
}

function connectivity(change: () => void) {
  window.addEventListener('online', change)
  window.addEventListener('offline', change)
  return () => {
    window.removeEventListener('online', change)
    window.removeEventListener('offline', change)
  }
}

export function App() {
  const online = useSyncExternalStore(connectivity, () => navigator.onLine)
  const { pathname } = useLocation()
  const path = (pathname.replace(/\/+$/, '') || '/').toLowerCase()
  const entry = Object.values(entryRoutes).find(route => route.path === path)
  const main = useRef<HTMLElement>(null)
  const [services, setServices] = useState<Services | null>(null)
  const [session, setSession] = useState<Session>('checking')
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    let live = true
    let stop: (() => void) | undefined
    createServices().then(next => {
      if (!live) return
      setServices(next)
      stop = observeSession(next, setSession)
    }).catch(() => {
      if (live) setFailed(true)
    })
    return () => { live = false; stop?.() }
  }, [])
  useEffect(() => {
    const current = routes.find(item => matchPath(item.path, path))
    document.title = (current?.label ?? 'Page not found') + ' · COR CHOIR'
    main.current?.focus()
  }, [path, session])

  if (failed) throw new Error('Service initialization failed')
  if (!services || session === 'checking') return <p role="status">Loading COR CHOIR…</p>

  if (!online && services.storage && ['active', 'active-admin', 'unavailable'].includes(session)) {
    return <main className="wrap" ref={main} tabIndex={-1}>
      <p role="status">Offline · Local emulator</p>
      <SignOut auth={services.auth} />
      <Downloads storage={services.storage} />
    </main>
  }

  const redirect = redirectFor(session, path)
  if (redirect) return <Navigate replace to={redirect} />
  const { auth, registration } = services

  return <ServiceContext.Provider value={services}>
    {import.meta.env.DEV && import.meta.env.VITE_USE_EMULATORS === "true" &&
      <p className="emulator-notice">Local emulator · Use test accounts only</p>}
    {!entry && <>
      <a className="skip" href="#content">Skip to content</a>
      <header>
        <div className="wrap bar">
          <Link className="brand" to={homePath}><Music aria-hidden size={26} /> COR CHOIR</Link>
          <nav aria-label="Main">
            {navigation.map(({ path, label, icon: Icon }) =>
              <NavLink key={path} to={path}>
                <Icon aria-hidden size={20} strokeWidth={1.8} />{label}
              </NavLink>
            )}
          </nav>
          <SignOut auth={auth} />
        </div>
      </header>
    </>}
    <main id="content" className={entry ? "entry" : "wrap"} ref={main} tabIndex={-1}>
      <ErrorBoundary key={pathname}>
        <Routes>
          <Route path={entryRoutes.welcome.path} element={<Welcome />} />
          <Route path={entryRoutes.signIn.path} element={<Credentials auth={auth} />} />
          <Route path={entryRoutes.reset.path} element={<Credentials auth={auth} reset />} />
          {session !== 'guest' && session !== 'active' && session !== 'active-admin' &&
            <Route path={entryRoutes.status.path} element={<AccountStatus status={session} auth={auth} />} />}
          <Route path={entryRoutes.register.path} element={
            session === 'unregistered' && registration
              ? <ChoirProfile auth={auth} service={registration} />
              : <CreateAccount auth={auth} />
          } />
          {flags.events && services.events &&
            <Route path={eventRoute.path} element={<EventDetails service={services.events} />} />}
          {flags.rehearsals && services.rehearsals &&
            <Route path={rehearsalRoute.path} element={<RehearsalDetails service={services.rehearsals}
              songs={services.songs} storage={services.storage} />} />}
          {flags.music && services.songs &&
            <Route path={songRoute.path} element={<SongDetails service={services.songs} storage={services.storage} />} />}
          {flags.more && services.notifications &&
            <Route path={notificationsRoute.path} element={<Notifications service={services.notifications} />} />}
          {flags.more && services.announcements && <>
            <Route path={announcementsRoute.path} element={<Announcements
              service={services.announcements} admin={session === 'active-admin'} />} />
            <Route path={announcementRoute.path} element={<AnnouncementDetails
              service={services.announcements} admin={session === 'active-admin'} />} />
          </>}
          {flags.more && services.storage &&
            <Route path={downloadsRoute.path} element={<Downloads storage={services.storage} />} />}
          {flags.more && services.profile &&
            <Route path={profileRoute.path} element={<MyProfile service={services.profile} />} />}
          {flags.more && services.directory &&
            <Route path={directoryRoute.path} element={
              <Directory service={services.directory} admin={session === 'active-admin'} />
            } />}
          {navigation.map(item => {
            if (item.path === morePath) {
              return <Route key={item.path} path={item.path} element={<>
                <h1>{item.label}</h1>
                <Link to={profileRoute.path} className="shortcut more-directory">
                  <span className="symbol"><UserRound size={24} aria-hidden /></span>
                  {profileRoute.label}
                  <ArrowRight className="arrow" size={21} aria-hidden />
                </Link>
                <Link to={directoryRoute.path} className="shortcut more-directory">
                  <span className="symbol"><Users size={24} aria-hidden /></span>
                  {directoryRoute.label}
                  <ArrowRight className="arrow" size={21} aria-hidden />
                </Link>
                {services.announcements && <Link to={announcementsRoute.path} className="shortcut more-directory">
                  <span className="symbol"><Megaphone size={24} aria-hidden /></span>
                  {announcementsRoute.label}
                  <ArrowRight className="arrow" size={21} aria-hidden />
                </Link>}
                {services.notifications && <Link to={notificationsRoute.path} className="shortcut more-directory">
                  <span className="symbol"><Bell size={24} aria-hidden /></span>
                  {notificationsRoute.label}
                  <ArrowRight className="arrow" size={21} aria-hidden />
                </Link>}
                {services.storage && <Link to={downloadsRoute.path} className="shortcut more-directory">
                  <span className="symbol"><Download size={24} aria-hidden /></span>
                  {downloadsRoute.label}
                  <ArrowRight className="arrow" size={21} aria-hidden />
                </Link>}
                {session === 'active-admin' && registration && <ReviewQueue service={registration} />}
              </>} />
            }
            if (item.flag === "events" && services.events) {
              return <Route key={item.path} path={item.path} element={<Events service={services.events} />} />
            }
            if (item.flag === "rehearsals" && services.rehearsals) {
              return <Route key={item.path} path={item.path} element={<Rehearsals service={services.rehearsals} />} />
            }
            if (item.flag === "music" && services.library) {
              return <Route key={item.path} path={item.path} element={<Library service={services.library} />} />
            }
            if (item.path === homePath && services.dashboard) {
              return <Route key={item.path} path={item.path} element={<Home service={services.dashboard} />} />
            }
            const Page = item.page
            return <Route key={item.path} path={item.path}
              element={Page ? <Page /> : <Placeholder item={item} />} />
          })}
          <Route path="*" element={<Placeholder />} />
        </Routes>
      </ErrorBoundary>
    </main>
  </ServiceContext.Provider>
}
