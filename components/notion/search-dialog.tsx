'use client'

import { useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { FileText, Search, X } from 'lucide-react'
import { searchPagesAction } from '@/app/actions/pages'
import { formatRelativeTime, pageTitle, type PageSummary } from '@/lib/pages'

export function SearchDialog({
  open,
  onClose,
  pages,
}: {
  open: boolean
  onClose: () => void
  pages: PageSummary[]
}) {
  const router = useRouter()
  const [query, setQuery] = useState('')
  const [serverResults, setServerResults] = useState<
    { id: string; title: string; icon: string | null; updatedAt: string }[] | null
  >(null)

  useEffect(() => {
    if (!open) {
      setQuery('')
      setServerResults(null)
      return
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, onClose])

  useEffect(() => {
    const trimmed = query.trim()
    if (!trimmed) {
      setServerResults(null)
      return
    }
    const timer = setTimeout(async () => {
      try {
        const res = await searchPagesAction(trimmed)
        setServerResults(res)
      } catch {
        setServerResults(null)
      }
    }, 200)
    return () => clearTimeout(timer)
  }, [query])

  const displayed = useMemo(() => {
    const trimmed = query.trim().toLowerCase()
    if (!trimmed) {
      return [...pages]
        .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
        .slice(0, 12)
    }
    if (serverResults) return serverResults
    return pages.filter((p) => pageTitle(p).toLowerCase().includes(trimmed))
  }, [query, pages, serverResults])

  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/35 px-4 pt-[14vh]"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="페이지 검색"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg overflow-hidden rounded-xl border border-border bg-popover shadow-2xl"
      >
        <div className="flex items-center gap-2.5 border-b border-border px-3.5 py-2.5">
          <Search className="size-4 shrink-0 text-muted-foreground" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="페이지 제목 또는 본문 검색..."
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
          <p className="px-2 py-1 text-[11px] font-medium text-muted-foreground">
            {query.trim() ? '검색 결과' : '최근 수정한 페이지'}
          </p>
          {displayed.length === 0 ? (
            <p className="py-8 text-center text-sm text-faint">일치하는 페이지가 없습니다.</p>
          ) : (
            <ul className="flex flex-col gap-0.5">
              {displayed.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => {
                      router.push(`/${item.id}`)
                      onClose()
                    }}
                    className="flex h-9 w-full items-center gap-2.5 rounded-md px-2.5 text-left text-sm text-foreground hover:bg-hover"
                  >
                    <span className="flex size-5 shrink-0 items-center justify-center text-base leading-none">
                      {item.icon ?? <FileText className="size-4 text-muted-foreground" />}
                    </span>
                    <span className="min-w-0 flex-1 truncate font-medium">{pageTitle(item)}</span>
                    <span className="shrink-0 text-xs text-faint">{formatRelativeTime(item.updatedAt)}</span>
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
