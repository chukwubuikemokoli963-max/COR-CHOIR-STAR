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
export interface StorageService {
  open(fileId: string, signal: AbortSignal): Promise<Blob>
  clearPrivateCache(): Promise<void>
}
export interface NotificationService {
  unreadCount(): Promise<number>
  markRead(id: string): Promise<void>
}

export interface Services {
  auth: AuthService
  data?: DataService
  registration?: RegistrationService
  directory?: DirectoryService
  profile?: ProfileService
  dashboard?: DashboardService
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
