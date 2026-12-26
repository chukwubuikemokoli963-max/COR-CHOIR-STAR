import { CalendarDays, Ellipsis, House, MicVocal, Music2, type LucideIcon } from 'lucide-react'
import type { ComponentType } from 'react'

export const flags = {
  rehearsals: true,
  music: true,
  events: true,
  more: true,
  privateMedia: false,
  push: false,
} as const

type Flags = Record<keyof typeof flags, boolean>
export type ChoirModule = {
  path: string
  label: string
  icon: LucideIcon
  flag?: keyof Flags
  shortcut?: boolean
  page?: ComponentType
  extensions?: Partial<Record<'widget' | 'settings' | 'admin', ComponentType>>
}

export const entryRoutes = {
  welcome: { path: '/', label: 'Welcome' },
  signIn: { path: '/sign-in', label: 'Sign in' },
  reset: { path: '/reset-password', label: 'Reset password' },
  status: { path: '/account-status', label: 'Account status' },
  register: { path: '/register', label: 'Register' },
} as const

export const homePath = '/home'
export const eventsPath = '/events'
export const eventRoute = { path: eventsPath + '/:eventId', label: 'Event details' }
export const eventLink = (id: string) => eventsPath + '/' + encodeURIComponent(id)
export const rehearsalPath = '/rehearsals'
export const rehearsalRoute = { path: rehearsalPath + '/:rehearsalId', label: 'Rehearsal details' }
export const rehearsalLink = (id: string) => rehearsalPath + '/' + encodeURIComponent(id)
export const musicPath = '/music'
export const songRoute = { path: musicPath + '/:scoreId', label: 'Song details' }
export const songPath = (id: string) => musicPath + '/' + encodeURIComponent(id)
export const morePath = '/more'
export const settingsRoute = { path: morePath + '/settings', label: 'Settings' }
export const adminRoute = { path: morePath + '/administration', label: 'Administration' }
export const announcementsRoute = { path: morePath + '/announcements', label: 'Announcements' }
export const announcementRoute = { path: announcementsRoute.path + '/:id', label: 'Announcement' }
export const announcementLink = (id: string) => announcementsRoute.path + '/' + encodeURIComponent(id)
export const notificationsRoute = { path: morePath + '/notifications', label: 'Notifications' }
export const downloadsRoute = { path: morePath + '/downloads', label: 'Downloads' }
export const profileRoute = { path: morePath + '/profile', label: 'My profile' }
export const directoryRoute = { path: morePath + '/members', label: 'Members' }

const modules: readonly ChoirModule[] = [
  { path: homePath, label: 'Home', icon: House },
  { path: rehearsalPath, label: 'Rehearsals', icon: MicVocal, flag: 'rehearsals', shortcut: true },
  { path: musicPath, label: 'Music', icon: Music2, flag: 'music', shortcut: true },
  { path: eventsPath, label: 'Events', icon: CalendarDays, flag: 'events', shortcut: true },
  { path: morePath, label: 'More', icon: Ellipsis, flag: 'more' },
]

export function enabledModules(overrides: Partial<Flags> = {}) {
  const enabled = { ...flags, ...overrides }
  return modules.filter(({ flag }) => !flag || enabled[flag])
}

export const navigation = enabledModules()
export const routes = [
  ...Object.values(entryRoutes), ...navigation,
  ...(flags.rehearsals ? [rehearsalRoute] : []),
  ...(flags.events ? [eventRoute] : []),
  ...(flags.music ? [songRoute] : []),
  ...(flags.more ? [directoryRoute, profileRoute, downloadsRoute, announcementsRoute, announcementRoute, notificationsRoute, settingsRoute, adminRoute] : []),
]
