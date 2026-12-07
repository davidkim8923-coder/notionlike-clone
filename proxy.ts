import type { NextRequest } from 'next/server'
import { updateSessionAndGuard } from '@/lib/auth/proxy-session'

export async function proxy(request: NextRequest) {
  return updateSessionAndGuard(request)
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)'],
}
