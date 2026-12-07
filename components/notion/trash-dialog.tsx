'use client'

import { useEffect, useMemo, useState, useTransition } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { FileText, RotateCcw, Search, Trash2, X } from 'lucide-react'
import { permanentlyDeletePageAction, restorePageAction } from '@/app/actions/pages'
import { formatRelativeTime, pageTitle, type PageSummary } from '@/lib/pages'

export function TrashDialog({
  open,
  onClose,
  archivedPages,
}: {
  open: boolean
  onClose: () => void
  archivedPages: PageSummary[]
}) {
  const router = useRouter()
  const pathname = usePathname()
  const [query, setQuery] = useState('')
  const [isPending, startTransition] = useTransition()

  useEffect(() => {
    if (!open) {
      setQuery('')
      return
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, onClose])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return archivedPages
    return archivedPages.filter((p) => pageTitle(p).toLowerCase().includes(q))
  }, [query, archivedPages])

  if (!open) return null

  const handleRestore = (pageId: string) => {
    startTransition(async () => {
      await restorePageAction(pageId)
      router.refresh()
    })
  }

  const handlePermanentDelete = (page: PageSummary) => {
    if (!window.confirm(`'${pageTitle(page)}' 페이지를 영구 삭제할까요? 이 작업은 되돌릴 수 없습니다.`)) {
      return
    }
    startTransition(async () => {
      const res = await permanentlyDeletePageAction(page.id)
      if (res.deletedIds.some((id) => pathname === `/${id}`)) {
        router.push('/')
      }
      router.refresh()
    })
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/35 px-4 pt-[14vh]"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="휴지통"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg overflow-hidden rounded-xl border border-border bg-popover shadow-2xl"
      >
        <div className="flex items-center gap-2.5 border-b border-border px-3.5 py-2.5">
          <Search className="size-4 shrink-0 text-muted-foreground" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="휴지통에서 페이지 검색..."
            className="flex-1 bg-transparent text-sm text-foreground placeholder:text-faint focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="flex size-6 items-center justify-center rounded-md text-muted-foreground hover:bg-hover"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="max-h-80 overflow-y-auto p-1.5">
          {filtered.length === 0 ? (
            <p className="py-10 text-center text-sm text-faint">휴지통이 비어 있습니다.</p>
          ) : (
            <ul className="flex flex-col gap-0.5">
              {filtered.map((item) => (
                <li
                  key={item.id}
                  className="flex h-9 items-center gap-2 rounded-md px-2.5 text-sm text-foreground hover:bg-hover"
                >
                  <button
                    type="button"
                    onClick={() => {
                      router.push(`/${item.id}`)
                      onClose()
                    }}
                    className="flex min-w-0 flex-1 items-center gap-2 text-left"
                  >
                    <span className="flex size-5 shrink-0 items-center justify-center text-base leading-none">
                      {item.icon ?? <FileText className="size-4 text-muted-foreground" />}
                    </span>
                    <span className="truncate">{pageTitle(item)}</span>
                    <span className="ml-auto shrink-0 pr-2 text-xs text-faint">
                      {formatRelativeTime(item.updatedAt)}
                    </span>
                  </button>
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => handleRestore(item.id)}
                    title="복원"
                    aria-label="페이지 복원"
                    className="flex size-7 items-center justify-center rounded-md text-muted-foreground hover:bg-background hover:text-foreground"
                  >
                    <RotateCcw className="size-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => handlePermanentDelete(item)}
                    title="영구 삭제"
                    aria-label="영구 삭제"
                    className="flex size-7 items-center justify-center rounded-md text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  )
}
