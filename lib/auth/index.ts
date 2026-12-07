import { cache } from 'react'
import { redirect } from 'next/navigation'
import type { AuthAdapter } from './adapter'
import { SupabaseAuthAdapter } from './adapters/supabase'
import type { AuthUser } from './types'

export const authAdapter: AuthAdapter = new SupabaseAuthAdapter()

export const getCurrentUser = cache(async (): Promise<AuthUser | null> => {
  return authAdapter.getCurrentUser()
})

export async function requireUser(): Promise<AuthUser> {
  const user = await getCurrentUser()
  if (!user) {
    redirect('/login')
  }
  return user
}

export type { AuthUser, OAuthProvider } from './types'
