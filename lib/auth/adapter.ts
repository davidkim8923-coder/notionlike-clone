import type { AuthUser, OAuthProvider } from './types'

export interface AuthAdapter {
  getCurrentUser(): Promise<AuthUser | null>
  signInWithOAuth(provider: OAuthProvider, redirectTo: string): Promise<{ url?: string; error?: string }>
  signOut(): Promise<void>
  updateUserProfile(userId: string, data: { name: string; avatarUrl?: string | null }): Promise<AuthUser>
}
