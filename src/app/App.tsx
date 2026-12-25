import { createContext, useEffect, useRef, useState } from 'react'
import { Link, Navigate, NavLink, Route, Routes, useLocation } from 'react-router'
import { ArrowRight, Music, Music4, UserRound, Users } from 'lucide-react'
import { createServices } from '../services/auth'
import type { Services } from '../services/contracts'
import { ErrorBoundary } from '../ui/ErrorBoundary'
import { AccountStatus, Credentials, SignOut } from './Account'
import { observeSession, redirectFor, type Session } from './session'
import { MyProfile } from './MyProfile'
import { Directory } from './Directory'
import { ChoirProfile, CreateAccount, ReviewQueue } from './Registration'
import { Welcome } from './Welcome'
import { directoryRoute, entryRoutes, flags, homePath, morePath, navigation, profileRoute, routes, type ChoirModule } from './registry'

export const ServiceContext = createContext<Services | null>(null)

function Home() {
  return <>
    <section className="banner">
      <div className="banner-text">
        <div className="site"><span /> UNIZIK Permanent Site</div>
        <h1>Chapel of<br />Redemption Choir</h1>
      </div>
    </section>
    <section aria-labelledby="explore">
      <h2 id="explore">Explore</h2>
      <div className="shortcuts">
        {navigation.filter(item => item.shortcut).map(({ label, icon: Icon, path }) =>
          <Link className="shortcut" to={path} key={path}>
            <span className="symbol"><Icon size={28} strokeWidth={1.6} aria-hidden /></span>
            {label}
            <ArrowRight className="arrow" size={21} aria-hidden />
          </Link>
        )}
      </div>
    </section>
    <div className="ornament" aria-hidden><Music4 size={21} /></div>
  </>
}

function Placeholder({ item }: { item?: ChoirModule }) {
  const Icon = item?.icon
  return <section className="notice">
    {Icon && <Icon aria-hidden size={38} />}
    <h1>{item?.label ?? 'Page not found'}</h1>
    {item && <p>This section is coming soon.</p>}
    <Link to={homePath}>Back to home</Link>
  </section>
}

export function App() {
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
    const current = routes.find(item => item.path === path)
    document.title = (current?.label ?? 'Page not found') + ' · COR CHOIR'
    main.current?.focus()
  }, [path, session])

  if (failed) throw new Error('Service initialization failed')
  if (!services || session === 'checking') return <p role="status">Loading COR CHOIR…</p>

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
              <NavLink key={path} to={path} end={path !== morePath}>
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
                {session === 'active-admin' && registration && <ReviewQueue service={registration} />}
              </>} />
            }
            const Page = item.page ?? (item.path === homePath ? Home : undefined)
            return <Route key={item.path} path={item.path}
              element={Page ? <Page /> : <Placeholder item={item} />} />
          })}
          <Route path="*" element={<Placeholder />} />
        </Routes>
      </ErrorBoundary>
    </main>
  </ServiceContext.Provider>
}
