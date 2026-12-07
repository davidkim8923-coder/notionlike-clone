import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import type { Database } from './database.types'
import { getSupabaseEnv } from './env'

export async function createSupabaseServerClient() {
  const cookieStore = await cookies()
  const { url, key, isConfigured, missing } = getSupabaseEnv()

  if (!isConfigured) {
    throw new Error(
      `Supabase 환경변수가 설정되지 않았습니다: ${missing.join(', ') || 'NEXT_PUBLIC_SUPABASE_URL 형식 오류'}`,
    )
  }

  return createServerClient<Database>(url, key, {
    cookies: {
      getAll() {
        return cookieStore.getAll()
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options)
          })
        } catch {
          // Server Component에서 호출된 경우 쿠키 쓰기 예외를 안전하게 무시합니다.
        }
      },
    },
  })
}
