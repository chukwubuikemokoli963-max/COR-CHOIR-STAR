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
export type Application = { name: string; voice: typeof voices[number]; consent: boolean }
export type RequestSummary = Pick<Application, 'name' | 'voice'> & { uid: string; email: string }
export type Decision = 'approved' | 'rejected'

export interface RegistrationService {
  email(): string | null
  apply(details: Application): Promise<void>
  observePending(listener: (requests: RequestSummary[] | null) => void): () => void
  review(uid: string, decision: Decision): Promise<void>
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
  storage?: StorageService
  notifications?: NotificationService
}
