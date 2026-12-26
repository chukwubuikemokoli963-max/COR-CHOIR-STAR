export type AccountStatus = 'pending' | 'active' | 'suspended' | 'deactivated'
export type Access = AccountStatus | 'rejected' | 'unregistered' | 'unavailable'
export type Role = 'choir-master' | 'administrator' | 'executive' | 'section-leader' | 'member'

// Identity is separate from membership. Only trusted services may grant access.
export type Identity = Readonly<{ uid: string; emailVerified: boolean }>
export interface AuthService {
  observe(listener: (identity: Identity | null) => void): () => void
  createAccount(email: string, password: string): Promise<void>
  signIn(email: string, password: string): Promise<void>
  signInWithGoogle(): Promise<void>
  resetPassword(email: string): Promise<void>
  signOut(): Promise<void>
}
export const voices = ['Soprano', 'Alto', 'Tenor', 'Bass'] as const
export type Application = { name: string; voice: typeof voices[number]; consent: boolean; listed: boolean }
export type RequestSummary = Pick<Application, 'name' | 'voice' | 'listed'> & { uid: string; email: string }
export type Decision = 'approved' | 'rejected'

export interface RegistrationService {
  email(): string | null
  apply(details: Application): Promise<void>
  observePending(listener: (requests: RequestSummary[] | null) => void): () => void
  review(item: RequestSummary, decision: Decision): Promise<void>
}

export type DirectoryMember = Pick<RequestSummary, 'uid' | 'name' | 'voice'>
export type DirectoryCursor = { key: string; uid: string }
export type DirectoryFilter = { prefix: string; voice: DirectoryMember['voice'] | '' }
export type DirectoryPage = { members: DirectoryMember[]; next?: DirectoryCursor }

export interface DirectoryService {
  page(filter: DirectoryFilter, after?: DirectoryCursor): Promise<DirectoryPage>
  isSelf(uid: string): boolean
  email(uid: string): Promise<string>
}

export interface DataService {
  observeAccess(uid: string, listener: (access: Access, canReview?: boolean) => void): () => void
}
export type PracticeFile = { id: string; title: string; kind: Material }
export interface StorageService {
  open(file: PracticeFile): Promise<Blob>
  save(file: PracticeFile): Promise<void>
  list(): Promise<PracticeFile[]>
  readSaved(file: PracticeFile): Promise<Blob>
  remove(file: PracticeFile): Promise<void>
  clearPrivateCache(): Promise<void>
}
export const topics = ['announcements', 'rehearsals', 'events'] as const
export type Topic = typeof topics[number]
export type Preferences = Record<Topic, boolean>
export type Update = { sourceId: string; topic: Topic; title: string; time: number }
export type InboxItem = Update & { id: string; read: boolean }
export type Inbox = { preferences: Preferences; items: InboxItem[] }
export interface NotificationService {
  load(): Promise<Inbox>
  unreadCount(): Promise<number>
  markRead(id: string, read?: boolean): Promise<void>
  savePreferences(value: Preferences): Promise<void>
}

export interface Services {
  admin?: AdminService
  auth: AuthService
  data?: DataService
  registration?: RegistrationService
  directory?: DirectoryService
  profile?: ProfileService
  dashboard?: DashboardService
  library?: LibraryService
  songs?: SongService
  rehearsals?: RehearsalService
  events?: EventService
  announcements?: AnnouncementService
  storage?: StorageService
  notifications?: NotificationService
}

export const avatars = ['Initials', 'Notes', 'Mic', 'Piano'] as const
export type ProfileFields = {
  name: string
  voice: DirectoryMember['voice'] | ''
  avatar: typeof avatars[number]
}
export type Profile = ProfileFields & { role: Role; status: AccountStatus; email: string; listed: boolean }
export interface ProfileService {
  load(): Promise<Profile>
  setListed(listed: boolean): Promise<void>
  save(fields: ProfileFields): Promise<void>
}

export interface Dashboard {
  activeMembers: number
  scores: number
  upcomingEvents: number
  refreshedAt: number
  rehearsal: { title: string; venue: string; startsAt: number } | null
  announcement: { title: string; body: string } | null
  scripture: { reference: string; verse: string } | null
}
export interface DashboardService {
  load(): Promise<Dashboard | null>
}

export const categories = ['Anthem', 'Hymn', 'Gospel', 'Classical', 'Contemporary', 'Other'] as const
export type ScoreFilter = { prefix: string; category: string } | 'favorites'
export type ScoreCursor = { id: string; key?: string }
export type Score = {
  id: string
  title: string
  composer: string
  category: string
  favorite: boolean
  download: 'Downloaded' | 'Not downloaded' | 'Status unavailable'
}
export interface LibraryService {
  page(filter: ScoreFilter, after?: ScoreCursor): Promise<{ scores: Score[]; next?: ScoreCursor }>
  setFavorite(id: string, save: boolean): Promise<void>
}

export const materials = ['PDF', ...voices, 'Reference'] as const
export type Material = typeof materials[number]
export type Song = Pick<Score, 'id' | 'title' | 'composer' | 'category'> & {
  arranger?: string
  voicing?: string
  lyrics?: string
  available: Material[]
}
export type Performance = { id: string; title: string; venue: string; startsAt: number }
export interface SongService {
  load(id: string): Promise<Song>
  history(id: string): Promise<Performance[]>
}

export type RehearsalCursor = { id: string; startsAt: number }
export type Rehearsal = RehearsalCursor & { title: string; venue: string; scoreIds: string[] }
export type Period = 'Upcoming' | 'Past'
export type ScheduleItem = { startsAt: number; title: string }
export type RehearsalPlan = Rehearsal & { schedule: ScheduleItem[]; notes: string }
export type LinkedScore = Pick<Score, 'id' | 'title'>
export interface RehearsalService {
  load(id: string): Promise<RehearsalPlan>
  page(period: Period, now: number, after?: RehearsalCursor): Promise<{
    items: Rehearsal[]; next?: RehearsalCursor
  }>
  music(ids: string[]): Promise<LinkedScore[]>
}

export const eventTypes = ['Service', 'Concert', 'Outreach', 'Wedding', 'Meeting', 'Other'] as const
export type EventType = typeof eventTypes[number]
export type EventFilter = { period: Period; type: EventType | ''; month: string }
export type ChoirEvent = { id: string; startsAt: number; title: string; venue: string; type: string }
export type EventCursor = Pick<ChoirEvent, 'id' | 'startsAt'>
export type ProgrammeItem = { title: string; startsAt?: number }
export type EventPlan = ChoirEvent & {
  endsAt?: number
  description: string
  programme: ProgrammeItem[]
  scoreIds: string[]
}
export interface EventService {
  load(id: string): Promise<EventPlan>
  music(ids: string[]): Promise<LinkedScore[]>
  page(filter: EventFilter, now: number, after?: EventCursor): Promise<{
    items: ChoirEvent[]; next?: EventCursor
  }>
}

export type AnnouncementCursor = { id: string; publishedAt: number }
export type Announcement = AnnouncementCursor & { title: string; body: string }
export interface AnnouncementService {
  page(after?: AnnouncementCursor): Promise<{
    items: Announcement[]; next?: AnnouncementCursor; pinned?: Announcement
  }>
  load(id: string): Promise<{ item: Announcement; pinned: boolean }>
  publish(title: string, body: string): Promise<string>
  pin(id: string | null): Promise<void>
}

export const roles: Record<Role, string> = {
  administrator: 'Administrator', member: 'Member', 'choir-master': 'Choir Master',
  executive: 'Executive', 'section-leader': 'Section Leader',
}
export const adminAreas = {
  accountStatus: 'Members & roles', scores: 'Music', rehearsals: 'Rehearsals', events: 'Events', adminAudit: 'Audit trail',
} as const
export type AdminArea = keyof typeof adminAreas
export type Catalog = 'scores' | 'rehearsals' | 'events'
export type Metadata = { title: string; published: boolean; composer?: string; category?: string
  venue?: string; startsAt?: number; type?: string }
export type AccessChange = { role: Role; status: Exclude<AccountStatus, 'pending'> }
export type ManagedRecord = { id: string; revision?: string } & (
  { area: 'accountStatus'; name: string; self: boolean } & AccessChange |
  { area: Catalog } & Metadata |
  { area: 'adminAudit'; actor: string; action: string; scope: string; target: string; at: number }
)
export type AdminPage = { rows: ManagedRecord[]; next?: () => Promise<AdminPage> }
export interface AdminService {
  page(area: AdminArea): Promise<AdminPage>
  access(member: Extract<ManagedRecord, { area: 'accountStatus' }>, change: AccessChange): Promise<void>
  save(area: Catalog, data: Metadata, previous?: ManagedRecord): Promise<void>
}
