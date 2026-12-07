'use server'

import { revalidatePath } from 'next/cache'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { authAdapter, requireUser } from '@/lib/auth'

async function resolveOrigin() {
  const h = await headers()
  const origin = h.get('origin')
  if (origin) return origin
  const host = h.get('x-forwarded-host') ?? h.get('host') ?? 'localhost:3000'
  const proto = h.get('x-forwarded-proto') ?? (host.startsWith('localhost') ? 'http' : 'https')
  return `${proto}://${host}`
}

export async function signInWithGoogleAction(nextUrl = '/') {
  const origin = await resolveOrigin()
  const safeNext = nextUrl.startsWith('/') && !nextUrl.startsWith('//') ? nextUrl : '/'
  const callbackUrl = new URL('/auth/callback', origin)
  if (safeNext !== '/') {
    callbackUrl.searchParams.set('next', safeNext)
  }

  const res = await authAdapter.signInWithOAuth('google', callbackUrl.toString())
  if (res.url) {
    redirect(res.url)
  }

  return {
    error:
      res.error ||
      'Google 로그인 시작에 실패했습니다. Supabase 대시보드에서 Google OAuth Provider 활성화 여부를 확인해 주세요.',
  }
}

export async function signOutAction() {
  await authAdapter.signOut()
  revalidatePath('/', 'layout')
  redirect('/login')
}

export async function updateProfileNameAction(name: string) {
  const user = await requireUser()
  const trimmed = name.trim()
  if (trimmed.length < 2 || trimmed.length > 30) {
    return { ok: false as const, error: '이름은 2~30자 사이로 입력해 주세요.' }
  }
  const updated = await authAdapter.updateUserProfile(user.id, { name: trimmed })
  revalidatePath('/', 'layout')
  return { ok: true as const, user: updated }
}
