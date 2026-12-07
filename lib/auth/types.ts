export type OAuthProvider = 'google' | 'kakao' | 'github'

export type AuthUser = {
  id: string
  email: string
  name: string
  avatarUrl?: string | null
  provider: string
}
