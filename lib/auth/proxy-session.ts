import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

export async function updateSessionAndGuard(request: NextRequest) {
  const { pathname } = request.nextUrl

  // 이메일/비밀번호 회원가입 폐기에 따라 /signup 접근은 /login으로 통합
  if (pathname === '/signup' || pathname.startsWith('/signup/')) {
    return NextResponse.redirect(new URL('/login', request.url))
  }

  let supabaseResponse = NextResponse.next({
    request,
  })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
          supabaseResponse = NextResponse.next({
            request,
          })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options),
          )
        },
      },
    },
  )

  if (pathname.startsWith('/auth/callback')) {
    return supabaseResponse
  }

  const {
    data: { user },
  } = await supabase.auth.getUser()

  const isLoginPage = pathname === '/login' || pathname.startsWith('/login/')

  if (!user && !isLoginPage) {
    const loginUrl = new URL('/login', request.url)
    if (pathname !== '/') {
      loginUrl.searchParams.set('next', pathname)
    }
    const redirectResponse = NextResponse.redirect(loginUrl)
    supabaseResponse.cookies.getAll().forEach((cookie) => {
      redirectResponse.cookies.set(cookie)
    })
    return redirectResponse
  }

  if (user && isLoginPage) {
    const homeResponse = NextResponse.redirect(new URL('/', request.url))
    supabaseResponse.cookies.getAll().forEach((cookie) => {
      homeResponse.cookies.set(cookie)
    })
    return homeResponse
  }

  return supabaseResponse
}
