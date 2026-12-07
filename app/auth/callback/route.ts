import { NextResponse, type NextRequest } from 'next/server'
import { ensureAppUser } from '@/lib/auth/sync-user'
import { createSupabaseServerClient } from '@/lib/supabase/server'

export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl
  const code = searchParams.get('code')
  const oauthError = searchParams.get('error_description') || searchParams.get('error')
  const next = searchParams.get('next') ?? '/'
  const safeNext = next.startsWith('/') && !next.startsWith('//') ? next : '/'

  if (oauthError) {
    const loginUrl = new URL('/login', origin)
    loginUrl.searchParams.set('error', oauthError)
    return NextResponse.redirect(loginUrl)
  }

  if (code) {
    const supabase = await createSupabaseServerClient()
    const { data, error } = await supabase.auth.exchangeCodeForSession(code)

    if (!error && data.user) {
      await ensureAppUser(data.user)
      return NextResponse.redirect(new URL(safeNext, origin))
    }

    const loginUrl = new URL('/login', origin)
    loginUrl.searchParams.set('error', error?.message || '구글 로그인 인증 코드 교환에 실패했습니다.')
    return NextResponse.redirect(loginUrl)
  }

  return NextResponse.redirect(new URL('/login', origin))
}
