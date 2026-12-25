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

const modules: readonly ChoirModule[] = [
  { path: '/', label: 'Home', icon: House },
  { path: '/rehearsals', label: 'Rehearsals', icon: MicVocal, flag: 'rehearsals', shortcut: true },
  { path: '/music', label: 'Music', icon: Music2, flag: 'music', shortcut: true },
  { path: '/events', label: 'Events', icon: CalendarDays, flag: 'events', shortcut: true },
  { path: '/more', label: 'More', icon: Ellipsis, flag: 'more' },
]

export function enabledModules(overrides: Partial<Flags> = {}) {
  const enabled = { ...flags, ...overrides }
  return modules.filter(({ flag }) => !flag || enabled[flag])
}

export const navigation = enabledModules()
