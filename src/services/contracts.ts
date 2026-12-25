export type AccountStatus = 'pending' | 'active' | 'suspended' | 'deactivated'
export type Access = AccountStatus | 'unregistered' | 'unavailable'
export type Role = 'choir-master' | 'administrator' | 'executive' | 'section-leader' | 'member'

// Identity is separate from membership. Only trusted services may grant access.
export type Identity = Readonly<{ uid: string; emailVerified: boolean }>
export interface AuthService {
  observe(listener: (identity: Identity | null) => void): () => void
  signIn(email: string, password: string): Promise<void>
  signInWithGoogle(): Promise<void>
  resetPassword(email: string): Promise<void>
  signOut(): Promise<void>
}
export interface DataService {
  observeAccess(uid: string, listener: (access: Access) => void): () => void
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
  storage?: StorageService
  notifications?: NotificationService
}
