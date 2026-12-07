'use client'

import { useState, useTransition } from 'react'
import { signInWithGoogleAction } from '@/app/actions/auth'
import { Button } from '@/components/ui/button'

function GoogleIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="size-4 shrink-0">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v2.98h3.86c2.26-2.09 3.56-5.17 3.56-8.8Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-2.98c-1.08.72-2.45 1.16-4.07 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.07A11.99 11.99 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.31a7.18 7.18 0 0 1 0-4.62V6.62H1.29a12 12 0 0 0 0 10.76l3.99-3.07Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0A11.99 11.99 0 0 0 1.29 6.62l3.99 3.07c.95-2.85 3.6-4.94 6.72-4.94Z"
      />
    </svg>
  )
}

export function LoginForm({
  nextUrl = '/',
  initialError,
}: {
  nextUrl?: string
  initialError?: string
}) {
  const [error, setError] = useState<string | null>(initialError ?? null)
  const [isPending, startTransition] = useTransition()

  const handleGoogleLogin = () => {
    setError(null)
    startTransition(async () => {
      const res = await signInWithGoogleAction(nextUrl)
      if (res?.error) {
        setError(res.error)
      }
    })
  }

  return (
    <div className="w-full max-w-[360px]">
      <div className="mb-8 text-center">
        <h1 className="text-2xl font-bold tracking-tight text-foreground">생각을 정리해 보세요</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Google 계정으로 간편하게 로그인하고 나만의 노션 워크스페이스를 시작하세요.
        </p>
      </div>

      <div className="flex flex-col gap-3">
        {error && (
          <div
            role="alert"
            className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2.5 text-xs leading-relaxed font-medium text-destructive"
          >
            {error}
          </div>
        )}

        <Button
          type="button"
          variant="outline"
          size="lg"
          disabled={isPending}
          onClick={handleGoogleLogin}
          className="h-10 w-full gap-2.5 border-input bg-background font-semibold text-foreground shadow-xs hover:bg-hover"
        >
          <GoogleIcon />
          {isPending ? 'Google 로그인으로 이동 중...' : 'Google 계정으로 계속하기'}
        </Button>
      </div>

      <p className="mt-6 text-center text-xs leading-relaxed text-faint">
        최초 로그인 시 자동으로 계정이 생성되며 기본 시작 페이지가 준비됩니다.
      </p>
    </div>
  )
}
