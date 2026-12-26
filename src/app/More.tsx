import {
  ArrowLeft, Bell, ChevronRight, Download, Megaphone, Settings2, ShieldCheck, UserRound, Users, type LucideIcon,
} from 'lucide-react'
import { Link } from 'react-router'
import type { RegistrationService, Services } from '../services/contracts'
import { SettingsControls } from './SettingsControls'
import { Admin } from './Admin'
import './admin.css'
import {
  adminRoute, announcementsRoute, directoryRoute, downloadsRoute, morePath, notificationsRoute, profileRoute, settingsRoute,
} from './registry'
import './more.css'

type MenuProps = { services: Services }
type MenuItemProps = { route: { path: string; label: string }; icon: LucideIcon; detail?: string }

function MenuItem({ route, icon: Icon, detail }: MenuItemProps) {
  return <Link className="menu-item" to={route.path}>
    <span className="menu-icon"><Icon size={20} aria-hidden /></span>
    <span>{route.label}{detail && <small>{detail}</small>}</span>
    <ChevronRight size={18} aria-hidden />
  </Link>
}

function BackToMore() {
  return <Link to={morePath} className="menu-back"><ArrowLeft size={17} aria-hidden />More</Link>
}

export function More({ services, admin }: MenuProps & { admin: boolean }) {
  return <div className="more-menu">
    <h1>More</h1>
    <div className="menu-groups">
      <section>
        <h2>Choir</h2>
        <div className="menu-list">
          {services.directory && <MenuItem route={directoryRoute} icon={Users} />}
          {services.announcements && <MenuItem route={announcementsRoute} icon={Megaphone} />}
          {services.notifications && <MenuItem route={notificationsRoute} icon={Bell} />}
        </div>
      </section>
      <section>
        <h2>Personal</h2>
        <div className="menu-list">
          {services.profile && <MenuItem route={profileRoute} icon={UserRound} />}
          {services.storage && <MenuItem route={downloadsRoute} icon={Download} />}
          <MenuItem route={settingsRoute} icon={Settings2} />
        </div>
      </section>
    </div>
    {admin && services.registration && services.admin && <div className="menu-admin">
      <MenuItem route={adminRoute} icon={ShieldCheck} />
    </div>}
  </div>
}

export function Settings({ services }: MenuProps) {
  return <div className="more-menu settings-menu">
    <BackToMore />
    <h1>{settingsRoute.label}</h1>
    <div className="menu-list">
      {services.profile && <MenuItem route={profileRoute} icon={UserRound} detail="Edit your name, voice part and avatar" />}
      {services.notifications && <MenuItem icon={Bell} detail="Choose which updates appear in your inbox"
        route={{ path: notificationsRoute.path + '?preferences=1', label: 'Notification preferences' }} />}
      {services.storage && <MenuItem route={downloadsRoute} icon={Download} detail="Manage files saved on this device" />}
    </div>
    <SettingsControls services={services} />
  </div>
}

export function Administration({ services, registration }: MenuProps & { registration: RegistrationService }) {
  return <div className="more-menu">
    <BackToMore />
    <h1>{adminRoute.label}</h1>
    <div className="menu-list">
      {services.directory && <MenuItem route={directoryRoute} icon={Users} />}
      {services.announcements && <MenuItem route={announcementsRoute} icon={Megaphone} />}
    </div>
    {services.admin && <Admin service={services.admin} registration={registration} />}
  </div>
}
