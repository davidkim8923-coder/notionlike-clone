import type { Metadata } from 'next'
import { LoginForm } from '@/components/auth/login-form'
import { getSupabaseEnv } from '@/lib/supabase/env'

export const metadata: Metadata = {
  title: '로그인 | 내 워크스페이스',
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>
}) {
  const params = await searchParams
  const env = getSupabaseEnv()

  let envError: string | undefined
  if (!env.isConfigured) {
    if (env.missing.length > 0) {
      envError = `배포 환경변수(${env.missing.join(', ')})가 설정되지 않았습니다. Vercel Settings → Environment Variables에 추가한 뒤 Redeploy 해주세요.`
    } else if (env.invalidUrl) {
      envError =
        'NEXT_PUBLIC_SUPABASE_URL 형식이 올바르지 않습니다. 따옴표 없이 https://... 형태로 입력한 뒤 Redeploy 해주세요.'
    }
  }

  return <LoginForm nextUrl={params.next || '/'} initialError={params.error || envError} />
}
