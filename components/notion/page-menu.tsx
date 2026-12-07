'use client'

import { useTransition } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { Copy, Ellipsis, Link2, PenLine, Star, Trash2 } from 'lucide-react'
import {
  archivePageAction,
  duplicatePageAction,
  updatePageMetaAction,
} from '@/app/actions/pages'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { formatRelativeTime, pageTitle, type PageSummary } from '@/lib/pages'
import { cn } from '@/lib/utils'

const itemClass = 'h-7 gap-2 rounded-md px-2 text-sm text-foreground'

export function PageMenu({
  page,
  triggerClassName,
  side = 'bottom',
}: {
  page: PageSummary
  triggerClassName?: string
  side?: 'bottom' | 'right'
}) {
  const router = useRouter()
  const pathname = usePathname()
  const [isPending, startTransition] = useTransition()

  const handleToggleFavorite = () => {
    startTransition(async () => {
      await updatePageMetaAction(page.id, { favorite: !page.favorite })
      router.refresh()
    })
  }

  const handleCopyLink = async () => {
    const url = `${window.location.origin}/${page.id}`
    try {
      await navigator.clipboard.writeText(url)
    } catch {
      // ignore clipboard errors
    }
  }

  const handleDuplicate = () => {
    startTransition(async () => {
      const { pageId } = await duplicatePageAction(page.id)
      router.push(`/${pageId}`)
    })
  }

  const handleRename = () => {
    const nextTitle = window.prompt('새 페이지 제목을 입력하세요:', page.title || '새 페이지')
    if (nextTitle === null) return
    startTransition(async () => {
      await updatePageMetaAction(page.id, { title: nextTitle.trim() })
      router.refresh()
    })
  }

  const handleArchive = () => {
    startTransition(async () => {
      const res = await archivePageAction(page.id)
      if (res.archivedIds.some((id) => pathname === `/${id}`)) {
        router.push('/')
      }
      router.refresh()
    })
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label="페이지 메뉴"
        onClick={(e) => e.stopPropagation()}
        className={cn(
          'flex size-6 items-center justify-center rounded-sm text-muted-foreground hover:bg-hover data-[popup-open]:bg-hover',
          triggerClassName,
        )}
      >
        <Ellipsis className="size-4" />
      </DropdownMenuTrigger>
      <DropdownMenuContent
        side={side}
        align="start"
        className="w-64 rounded-lg p-1 shadow-[0_0_0_1px_rgba(15,15,15,0.05),0_3px_6px_rgba(15,15,15,0.1),0_9px_24px_rgba(15,15,15,0.2)] ring-0"
      >
        <DropdownMenuItem disabled={isPending} onClick={handleToggleFavorite} className={itemClass}>
          <Star className={cn('size-4 text-muted-foreground', page.favorite && 'fill-[#f6c050] text-[#f6c050]')} />
          {page.favorite ? '즐겨찾기에서 제거' : '즐겨찾기에 추가'}
        </DropdownMenuItem>
        <DropdownMenuSeparator className="my-1 bg-border" />
        <DropdownMenuItem onClick={handleCopyLink} className={itemClass}>
          <Link2 className="size-4 text-muted-foreground" />
          링크 복사
        </DropdownMenuItem>
        <DropdownMenuItem disabled={isPending} onClick={handleDuplicate} className={itemClass}>
          <Copy className="size-4 text-muted-foreground" />
          복제
          <DropdownMenuShortcut className="text-xs text-faint">Ctrl+D</DropdownMenuShortcut>
        </DropdownMenuItem>
        <DropdownMenuItem disabled={isPending} onClick={handleRename} className={itemClass}>
          <PenLine className="size-4 text-muted-foreground" />
          이름 바꾸기
        </DropdownMenuItem>
        <DropdownMenuItem
          variant="destructive"
          disabled={isPending}
          onClick={handleArchive}
          className={cn(itemClass, 'text-destructive focus:text-destructive')}
        >
          <Trash2 className="size-4" />
          휴지통으로 이동
        </DropdownMenuItem>
        <DropdownMenuSeparator className="my-1 bg-border" />
        <div className="flex flex-col gap-0.5 px-2 py-1.5 text-xs leading-relaxed text-faint">
          <span>최종 편집자: {page.editedBy}</span>
          <span suppressHydrationWarning>{formatRelativeTime(page.updatedAt)}</span>
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
