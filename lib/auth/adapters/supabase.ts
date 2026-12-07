import { createSupabaseServerClient } from '@/lib/supabase/server'
import type { AuthAdapter } from '../adapter'
import { ensureAppUser } from '../sync-user'
import type { AuthUser, OAuthProvider } from '../types'

export class SupabaseAuthAdapter implements AuthAdapter {
  async getCurrentUser(): Promise<AuthUser | null> {
    const supabase = await createSupabaseServerClient()
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser()

    if (error || !user) return null
    return ensureAppUser(user)
  }

  async signInWithOAuth(provider: OAuthProvider, redirectTo: string): Promise<{ url?: string; error?: string }> {
    const supabase = await createSupabaseServerClient()
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider,
      options: {
        redirectTo,
        queryParams:
          provider === 'google'
            ? {
                access_type: 'offline',
                prompt: 'select_account',
              }
            : undefined,
      },
    })

    if (error) {
      return { error: error.message }
    }

    return { url: data.url ?? undefined }
  }

  async signOut(): Promise<void> {
    const supabase = await createSupabaseServerClient()
    await supabase.auth.signOut()
  }

  async updateUserProfile(userId: string, data: { name: string; avatarUrl?: string | null }): Promise<AuthUser> {
    const supabase = await createSupabaseServerClient()
    const { data: updated, error } = await supabase
      .from('profiles')
      .update({
        name: data.name.trim(),
        ...(data.avatarUrl !== undefined ? { avatar_url: data.avatarUrl } : {}),
      })
      .eq('id', userId)
      .select('id, email, name, avatar_url, provider')
      .single()

    if (error || !updated) {
      throw new Error(error?.message || '프로필 수정에 실패했습니다.')
    }

    return {
      id: updated.id,
      email: updated.email,
      name: updated.name,
      avatarUrl: updated.avatar_url,
      provider: updated.provider,
    }
  }
}
