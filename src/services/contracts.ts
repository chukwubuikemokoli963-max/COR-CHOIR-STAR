export type AccountStatus = 'pending' | 'active' | 'suspended' | 'deactivated'
export type Role = 'choir-master' | 'administrator' | 'executive' | 'section-leader' | 'member'

// Identity is separate from membership. Only trusted services may grant access.
export type Identity = Readonly<{ uid: string; emailVerified: boolean }>
export interface AuthService {
  observe(listener: (identity: Identity | null) => void): () => void
  signOut(): Promise<void>
}
export interface DataService {
  membership(): Promise<{ status: AccountStatus; role: Role } | null>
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
