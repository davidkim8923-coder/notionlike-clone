import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'
import { getSupabaseEnv } from '@/lib/supabase/env'

export async function updateSessionAndGuard(request: NextRequest) {
  const { pathname } = request.nextUrl

  if (pathname === '/signup' || pathname.startsWith('/signup/')) {
    return NextResponse.redirect(new URL('/login', request.url))
  }

  const isLoginPage = pathname === '/login' || pathname.startsWith('/login/')
  const env = getSupabaseEnv()

  // 환경변수 누락/오류 시 500 Internal Server Error 대신 로그인 화면에 정확한 안내 메시지를 표시합니다.
  if (!env.isConfigured) {
    if (isLoginPage) {
      return NextResponse.next()
    }
    const loginUrl = new URL('/login', request.url)
    return NextResponse.redirect(loginUrl)
  }

  try {
    let supabaseResponse = NextResponse.next({
      request,
    })

    const supabase = createServerClient(env.url, env.key, {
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
    })

    if (pathname.startsWith('/auth/callback')) {
      return supabaseResponse
    }

    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user && !isLoginPage) {
      const loginUrl = new URL('/login', request.url)
      if (pathname !== '/') {
        loginUrl.searchParams.set('next', pathname)
      }
      const redirectResponse = NextResponse.redirect(loginUrl)
      supabaseResponse.cookies.getAll().forEach((cookie) => {
        redirectResponse.cookies.set(cookie.name, cookie.value)
      })
      return redirectResponse
    }

    if (user && isLoginPage) {
      const homeResponse = NextResponse.redirect(new URL('/', request.url))
      supabaseResponse.cookies.getAll().forEach((cookie) => {
        homeResponse.cookies.set(cookie.name, cookie.value)
      })
      return homeResponse
    }

    return supabaseResponse
  } catch (err) {
    console.error('[proxy-session] Failed to verify session:', err)
    if (isLoginPage) {
      return NextResponse.next()
    }
    return NextResponse.redirect(new URL('/login', request.url))
  }
}
