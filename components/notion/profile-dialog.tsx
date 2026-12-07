'use client'

import { useEffect, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { X } from 'lucide-react'
import { updateProfileNameAction } from '@/app/actions/auth'
import { Button } from '@/components/ui/button'
import type { AuthUser } from '@/lib/auth/types'

export function ProfileDialog({
  open,
  onClose,
  user,
}: {
  open: boolean
  onClose: () => void
  user: AuthUser
}) {
  const router = useRouter()
  const [name, setName] = useState(user.name)
  const [error, setError] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()

  useEffect(() => {
    if (open) {
      setName(user.name)
      setError(null)
    }
  }, [open, user.name])

  if (!open) return null

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    startTransition(async () => {
      const res = await updateProfileNameAction(name)
      if (!res.ok) {
        setError(res.error)
        return
      }
      router.refresh()
      onClose()
    })
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 px-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="내 계정 설정"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm rounded-xl border border-border bg-popover p-5 shadow-2xl"
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-base font-semibold text-foreground">내 계정 정보</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="flex size-6 items-center justify-center rounded-md text-muted-foreground hover:bg-hover"
          >
            <X className="size-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
          <div className="flex flex-col gap-1">
            <span className="text-xs font-medium text-muted-foreground">이메일</span>
            <p className="rounded-md bg-muted px-3 py-2 text-sm text-muted-foreground">{user.email}</p>
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="profile-name" className="text-xs font-medium text-muted-foreground">
              표시 이름
            </label>
            <input
              id="profile-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              minLength={2}
              maxLength={30}
              className="h-9 rounded-md border border-input bg-background px-3 text-sm text-foreground focus:border-primary focus:ring-2 focus:ring-ring/30 focus:outline-none"
            />
          </div>

          {error && <p className="text-xs text-destructive">{error}</p>}

          <div className="mt-1 flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={onClose} disabled={isPending}>
              취소
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending ? '저장 중...' : '저장'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}
