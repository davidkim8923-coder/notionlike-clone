'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Check, ChevronsRight, FileText, Menu, Star } from 'lucide-react'
import { updatePageMetaAction } from '@/app/actions/pages'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { formatRelativeTime, getBreadcrumbFromList, pageTitle, type PageSummary } from '@/lib/pages'
import { useSidebar, useWorkspace } from './app-shell'
import { PageMenu } from './page-menu'

const iconButton = 'flex size-7 items-center justify-center rounded-md text-foreground/80 hover:bg-hover'

export function Topbar({ page }: { page?: PageSummary }) {
  const router = useRouter()
  const { open, setOpen } = useSidebar()
  const { pages, saveStatus } = useWorkspace()
  const [copied, setCopied] = useState(false)
  const [isTogglingFav, startFavTransition] = useTransition()

  const livePage = page ? pages.find((p) => p.id === page.id) ?? page : undefined
  const trail = livePage ? getBreadcrumbFromList(pages, livePage.id) : []
  const displayTrail = trail.length > 0 ? trail : livePage ? [livePage] : []

  const handleToggleFav = () => {
    if (!livePage) return
    startFavTransition(async () => {
      await updatePageMetaAction(livePage.id, { favorite: !livePage.favorite })
      router.refresh()
    })
  }

  const handleShare = async () => {
    if (!livePage) return
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/${livePage.id}`)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {
      // ignore
    }
  }

  const statusText =
    saveStatus === 'saving'
      ? '저장 중...'
      : saveStatus === 'saved'
        ? '모든 변경사항 저장됨'
        : saveStatus === 'error'
          ? '저장 실패'
          : livePage
            ? `편집: ${formatRelativeTime(livePage.updatedAt)}`
            : ''

  return (
    <header className="flex h-11 shrink-0 items-center gap-2 px-3">
      {!open && (
        <Tooltip>
          <TooltipTrigger
            onClick={() => setOpen(true)}
            aria-label="사이드바 열기"
            className={`group/open ${iconButton} text-muted-foreground`}
          >
            <Menu className="size-[18px] group-hover/open:hidden" />
            <ChevronsRight className="hidden size-[18px] group-hover/open:block" />
          </TooltipTrigger>
          <TooltipContent>사이드바 열기 (Ctrl+\)</TooltipContent>
        </Tooltip>
      )}

      <nav aria-label="경로" className="flex min-w-0 flex-1 items-center text-sm">
        {livePage ? (
          <ol className="flex min-w-0 items-center">
            {displayTrail.map((crumb, i) => (
              <li key={crumb.id} className="flex min-w-0 items-center">
                {i > 0 && <span className="mx-0.5 text-faint">/</span>}
                <Link
                  href={`/${crumb.id}`}
                  aria-current={i === displayTrail.length - 1 ? 'page' : undefined}
                  className="flex h-6 min-w-0 items-center gap-1.5 rounded-md px-1.5 text-foreground hover:bg-hover"
                >
                  <span className="text-sm leading-none">
                    {crumb.icon ?? <FileText className="size-4 text-muted-foreground" />}
                  </span>
                  <span className="max-w-40 truncate">{pageTitle(crumb)}</span>
                </Link>
              </li>
            ))}
          </ol>
        ) : (
          <span className="flex h-6 items-center gap-1.5 px-1.5 text-foreground">홈</span>
        )}
      </nav>

      {livePage && (
        <div className="flex shrink-0 items-center gap-1">
          <span suppressHydrationWarning className="hidden px-2 text-xs text-muted-foreground md:inline">
            {statusText}
          </span>
          <button
            type="button"
            onClick={handleShare}
            className="flex h-7 items-center gap-1 rounded-md px-2 text-sm text-foreground hover:bg-hover"
          >
            {copied ? (
              <>
                <Check className="size-3.5 text-primary" />
                <span className="text-xs text-primary">링크 복사됨</span>
              </>
            ) : (
              '공유'
            )}
          </button>
          <Tooltip>
            <TooltipTrigger
              onClick={handleToggleFav}
              disabled={isTogglingFav}
              aria-label="즐겨찾기"
              className={iconButton}
            >
              <Star
                className={`size-[18px] ${livePage.favorite ? 'fill-[#f6c050] text-[#f6c050]' : ''}`}
                strokeWidth={1.8}
              />
            </TooltipTrigger>
            <TooltipContent>{livePage.favorite ? '즐겨찾기에서 제거' : '즐겨찾기에 추가'}</TooltipContent>
          </Tooltip>
          <PageMenu page={livePage} triggerClassName="size-7 rounded-md text-foreground/80 [&_svg]:size-[18px]" />
        </div>
      )}
    </header>
  )
}
