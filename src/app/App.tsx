import { createContext, useEffect, useRef, useState } from 'react'
import { Link, NavLink, Route, Routes, useLocation } from 'react-router'
import { ArrowRight, Music, Music4 } from 'lucide-react'
import { createAuth } from '../services/auth'
import type { Services } from '../services/contracts'
import { ErrorBoundary } from '../ui/ErrorBoundary'
import { navigation, type ChoirModule } from './registry'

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
    <Link to="/">Back to home</Link>
  </section>
}

export function App() {
  const { pathname } = useLocation()
  const main = useRef<HTMLElement>(null)
  const [services, setServices] = useState<Services | null>(null)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    let live = true
    createAuth().then(auth => {
      if (live) setServices({ auth })
    }).catch(() => {
      if (live) setFailed(true)
    })
    return () => { live = false }
  }, [])
  useEffect(() => {
    const current = navigation.find(item => item.path === (pathname.replace(/\/$/, '') || '/').toLowerCase())
    document.title = (current?.label ?? 'Page not found') + ' · COR CHOIR'
    main.current?.focus()
  }, [pathname])

  if (failed) throw new Error('Service initialization failed')
  if (!services) return <p role="status">Loading COR CHOIR…</p>

  return <ServiceContext.Provider value={services}>
    <a className="skip" href="#content">Skip to content</a>
    <header>
      <div className="wrap bar">
        <Link className="brand" to="/"><Music aria-hidden size={26} /> COR CHOIR</Link>
        <nav aria-label="Main">
          {navigation.map(({ path, label, icon: Icon }) =>
            <NavLink key={path} to={path} end>
              <Icon aria-hidden size={20} strokeWidth={1.8} />{label}
            </NavLink>
          )}
        </nav>
      </div>
    </header>
    <main id="content" className="wrap" ref={main} tabIndex={-1}>
      <ErrorBoundary key={pathname}>
        <Routes>
          {navigation.map(item => {
            const Page = item.page ?? (item.path === '/' ? Home : undefined)
            return <Route key={item.path} path={item.path}
              element={Page ? <Page /> : <Placeholder item={item} />} />
          })}
          <Route path="*" element={<Placeholder />} />
        </Routes>
      </ErrorBoundary>
    </main>
  </ServiceContext.Provider>
}
