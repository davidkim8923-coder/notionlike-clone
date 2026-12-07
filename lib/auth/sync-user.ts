import type { User } from '@supabase/supabase-js'
import { createSupabaseServerClient } from '@/lib/supabase/server'
import type { AuthUser } from './types'

export function extractIdentityFromSupabaseUser(user: User): AuthUser {
  const email = user.email ?? ''
  const meta = user.user_metadata ?? {}
  const name =
    (typeof meta.full_name === 'string' && meta.full_name.trim()) ||
    (typeof meta.name === 'string' && meta.name.trim()) ||
    (email ? email.split('@')[0] : '사용자')
  const avatarUrl = typeof meta.avatar_url === 'string' ? meta.avatar_url : null
  const provider =
    (typeof user.app_metadata?.provider === 'string' && user.app_metadata.provider) || 'google'

  return {
    id: user.id,
    email,
    name,
    avatarUrl,
    provider,
  }
}

/**
 * Supabase `auth.users` 회원 정보를 `public.profiles` 테이블과 동기화해 반환합니다.
 * DB의 `on_auth_user_created` 트리거가 최초 가입 시 프로필과 온보딩 페이지를 자동 생성하지만,
 * 혹시 프로필 행이 누락된 경우에도 안전하게 보정합니다.
 */
export async function ensureAppUser(supabaseUser: User): Promise<AuthUser> {
  const supabase = await createSupabaseServerClient()
  const fallback = extractIdentityFromSupabaseUser(supabaseUser)

  const { data: profile } = await supabase
    .from('profiles')
    .select('id, email, name, avatar_url, provider')
    .eq('id', supabaseUser.id)
    .maybeSingle()

  if (profile) {
    return {
      id: profile.id,
      email: profile.email,
      name: profile.name,
      avatarUrl: profile.avatar_url,
      provider: profile.provider,
    }
  }

  const { data: inserted } = await supabase
    .from('profiles')
    .upsert({
      id: fallback.id,
      email: fallback.email,
      name: fallback.name,
      avatar_url: fallback.avatarUrl ?? null,
      provider: fallback.provider,
    })
    .select('id, email, name, avatar_url, provider')
    .single()

  if (inserted) {
    return {
      id: inserted.id,
      email: inserted.email,
      name: inserted.name,
      avatarUrl: inserted.avatar_url,
      provider: inserted.provider,
    }
  }

  return fallback
}
