'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { ChevronRight, FileText, Plus } from 'lucide-react'
import { createPageAction } from '@/app/actions/pages'
import { getChildrenFromList, pageTitle, type PageSummary } from '@/lib/pages'
import { cn } from '@/lib/utils'
import { useWorkspace } from './app-shell'
import { PageMenu } from './page-menu'

export function SidebarPageItem({ page, depth }: { page: PageSummary; depth: number }) {
  const pathname = usePathname()
  const router = useRouter()
  const { pages } = useWorkspace()
  const active = pathname === `/${page.id}`
  const childPages = getChildrenFromList(pages, page.id)
  const [expanded, setExpanded] = useState(() => childPages.some((child) => pathname === `/${child.id}`))
  const [isAddingChild, startTransition] = useTransition()

  const handleAddChild = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setExpanded(true)
    startTransition(async () => {
      const { pageId } = await createPageAction({ parentId: page.id })
      router.push(`/${pageId}`)
    })
  }

  return (
    <div>
      <div
        className={cn(
          'group/item relative flex h-[30px] items-center rounded-md pr-1 text-sm font-medium text-sidebar-foreground hover:bg-sidebar-accent has-[[data-popup-open]]:bg-sidebar-accent',
          active && 'bg-sidebar-accent text-foreground',
        )}
        style={{ paddingLeft: 8 + depth * 12 }}
      >
        <span className="relative z-10 mr-2 flex size-[22px] shrink-0 items-center justify-center">
          <span className="flex items-center justify-center text-base leading-none group-hover/item:invisible">
            {page.icon ?? <FileText className="size-[18px] text-muted-foreground" strokeWidth={1.8} />}
          </span>
          <button
            type="button"
            aria-label={expanded ? '접기' : '펼치기'}
            aria-expanded={expanded}
            onClick={(e) => {
              e.preventDefault()
              e.stopPropagation()
              setExpanded((v) => !v)
            }}
            className="invisible absolute inset-0 flex items-center justify-center rounded-sm text-muted-foreground hover:bg-hover group-hover/item:visible"
          >
            <ChevronRight className={cn('size-4 transition-transform', expanded && 'rotate-90')} />
          </button>
        </span>
        <Link href={`/${page.id}`} className="min-w-0 flex-1 truncate after:absolute after:inset-0 after:content-['']">
          {pageTitle(page)}
        </Link>
        <div className="relative z-10 flex items-center gap-0.5 opacity-0 group-hover/item:opacity-100 has-[[data-popup-open]]:opacity-100">
          <PageMenu page={page} side="right" triggerClassName="size-5" />
          <button
            type="button"
            disabled={isAddingChild}
            onClick={handleAddChild}
            aria-label="하위 페이지 추가"
            className="flex size-5 items-center justify-center rounded-sm text-muted-foreground hover:bg-hover disabled:opacity-50"
          >
            <Plus className="size-4" />
          </button>
        </div>
      </div>
      {expanded && (
        <div className="flex flex-col gap-px">
          {childPages.length > 0 ? (
            childPages.map((child) => <SidebarPageItem key={child.id} page={child} depth={depth + 1} />)
          ) : (
            <p className="h-[30px] text-xs leading-[30px] text-faint" style={{ paddingLeft: 38 + depth * 12 }}>
              하위 페이지 없음
            </p>
          )}
        </div>
      )}
    </div>
  )
}
