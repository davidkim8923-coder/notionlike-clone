'use client'

import { useTransition } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  ChevronsLeft,
  ChevronsUpDown,
  House,
  LogOut,
  Plus,
  Search,
  Settings,
  SquarePen,
  Trash2,
  UserRound,
} from 'lucide-react'
import { signOutAction } from '@/app/actions/auth'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { getChildrenFromList } from '@/lib/pages'
import { useSidebar, useWorkspace } from './app-shell'
import { SidebarPageItem } from './sidebar-page-item'

const rowClass =
  'flex h-[30px] w-full items-center gap-2 rounded-md px-2 text-sm font-medium text-sidebar-foreground hover:bg-sidebar-accent disabled:opacity-50'

function NavRow({
  href,
  icon: Icon,
  label,
  active,
  badge,
  shortcut,
  onClick,
}: {
  href?: string
  icon: typeof Search
  label: string
  active?: boolean
  badge?: number
  shortcut?: string
  onClick?: () => void
}) {
  const content = (
    <>
      <Icon className="size-[18px] shrink-0 text-muted-foreground" strokeWidth={1.8} />
      <span className="flex-1 truncate text-left">{label}</span>
      {shortcut && <span className="text-[11px] text-faint">{shortcut}</span>}
      {badge !== undefined && badge > 0 && (
        <span className="rounded-full bg-muted px-1.5 py-0.5 text-[11px] leading-none text-muted-foreground">
          {badge}
        </span>
      )}
    </>
  )
  return href ? (
    <Link href={href} className={`${rowClass} ${active ? 'bg-sidebar-accent text-foreground' : ''}`}>
      {content}
    </Link>
  ) : (
    <button type="button" onClick={onClick} className={rowClass}>
      {content}
    </button>
  )
}

function SectionHeader({ label, onAdd }: { label: string; onAdd?: () => void }) {
  return (
    <div className="group/section flex h-[30px] items-center justify-between rounded-md px-2 hover:bg-sidebar-accent">
      <span className="text-xs font-medium text-muted-foreground">{label}</span>
      {onAdd && (
        <button
          type="button"
          onClick={onAdd}
          aria-label="페이지 추가"
          className="flex size-5 items-center justify-center rounded-sm text-muted-foreground opacity-0 hover:bg-hover group-hover/section:opacity-100"
        >
          <Plus className="size-4" />
        </button>
      )}
    </div>
  )
}

export function Sidebar() {
  const pathname = usePathname()
  const { setOpen } = useSidebar()
  const { user, pages, archivedPages, createNewPage, isCreatingPage, openSearch, openTrash, openProfile } =
    useWorkspace()
  const [isLoggingOut, startLogoutTransition] = useTransition()

  const rootPages = getChildrenFromList(pages, null)
  const favorites = pages.filter((page) => page.favorite)
  const initial = user.name.trim().slice(0, 1).toUpperCase() || 'U'

  return (
    <div className="group/sidebar flex h-full w-60 flex-col">
      <div className="flex items-center gap-1 px-2 pt-2 pb-1">
        <DropdownMenu>
          <DropdownMenuTrigger
            aria-label="워크스페이스 및 계정 메뉴"
            className="flex h-8 min-w-0 flex-1 items-center gap-2 rounded-md px-1.5 text-left hover:bg-sidebar-accent data-[popup-open]:bg-sidebar-accent"
          >
            {user.avatarUrl ? (
              <img
                src={user.avatarUrl}
                alt=""
                referrerPolicy="no-referrer"
                className="size-5 shrink-0 rounded-sm object-cover"
              />
            ) : (
              <span className="flex size-5 shrink-0 items-center justify-center rounded-sm bg-foreground/80 text-[11px] font-semibold text-background">
                {initial}
              </span>
            )}
            <span className="truncate text-sm font-semibold text-foreground">{user.name}의 Notion</span>
            <ChevronsUpDown className="ml-auto size-3.5 shrink-0 text-muted-foreground" />
          </DropdownMenuTrigger>
          <DropdownMenuContent side="bottom" align="start" className="w-64 rounded-lg p-1.5 shadow-lg">
            <div className="flex items-center gap-2.5 px-2 py-2">
              {user.avatarUrl ? (
                <img
                  src={user.avatarUrl}
                  alt=""
                  referrerPolicy="no-referrer"
                  className="size-8 shrink-0 rounded-md object-cover"
                />
              ) : (
                <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-foreground/85 text-sm font-semibold text-background">
                  {initial}
                </span>
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-foreground">{user.name}</p>
                <p className="truncate text-xs text-muted-foreground">{user.email}</p>
              </div>
            </div>
            <DropdownMenuSeparator className="my-1 bg-border" />
            <DropdownMenuItem onClick={openProfile} className="h-8 gap-2 rounded-md px-2 text-sm">
              <UserRound className="size-4 text-muted-foreground" />
              내 계정 정보 수정
            </DropdownMenuItem>
            <DropdownMenuItem
              variant="destructive"
              disabled={isLoggingOut}
              onClick={() => startLogoutTransition(() => signOutAction())}
              className="h-8 gap-2 rounded-md px-2 text-sm"
            >
              <LogOut className="size-4" />
              {isLoggingOut ? '로그아웃 중...' : '로그아웃'}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        <Tooltip>
          <TooltipTrigger
            onClick={() => setOpen(false)}
            aria-label="사이드바 닫기"
            className="flex size-7 items-center justify-center rounded-md text-muted-foreground opacity-0 transition-opacity hover:bg-hover group-hover/sidebar:opacity-100"
          >
            <ChevronsLeft className="size-[18px]" />
          </TooltipTrigger>
          <TooltipContent>사이드바 닫기 (Ctrl+\)</TooltipContent>
        </Tooltip>

        <Tooltip>
          <TooltipTrigger
            onClick={() => createNewPage()}
            disabled={isCreatingPage}
            aria-label="새 페이지"
            className="flex size-7 items-center justify-center rounded-md text-muted-foreground hover:bg-hover disabled:opacity-50"
          >
            <SquarePen className="size-[18px]" />
          </TooltipTrigger>
          <TooltipContent>새 페이지 만들기</TooltipContent>
        </Tooltip>
      </div>

      <nav aria-label="주요 메뉴" className="flex flex-col gap-px px-2 pb-2">
        <NavRow icon={Search} label="검색" shortcut="Ctrl+K" onClick={openSearch} />
        <NavRow href="/" icon={House} label="홈" active={pathname === '/'} />
      </nav>

      <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-2 pb-2">
        {favorites.length > 0 && (
          <section aria-label="즐겨찾기" className="flex flex-col gap-px">
            <SectionHeader label="즐겨찾기" />
            {favorites.map((page) => (
              <SidebarPageItem key={`fav-${page.id}`} page={page} depth={0} />
            ))}
          </section>
        )}

        <section aria-label="개인 페이지" className="flex flex-col gap-px">
          <SectionHeader label="개인 페이지" onAdd={() => createNewPage()} />
          {rootPages.length === 0 ? (
            <p className="px-2 py-1 text-xs text-faint">아직 만든 페이지가 없습니다.</p>
          ) : (
            rootPages.map((page) => <SidebarPageItem key={page.id} page={page} depth={0} />)
          )}
          <button
            type="button"
            disabled={isCreatingPage}
            onClick={() => createNewPage()}
            className={`${rowClass} text-muted-foreground`}
          >
            <Plus className="size-[18px] text-muted-foreground" strokeWidth={1.8} />
            페이지 추가
          </button>
        </section>

        <section aria-label="기타" className="mt-auto flex flex-col gap-px pt-2">
          <NavRow icon={Settings} label="계정 설정" onClick={openProfile} />
          <NavRow icon={Trash2} label="휴지통" badge={archivedPages.length} onClick={openTrash} />
        </section>
      </div>

      <div className="border-t border-sidebar-border p-2">
        <button
          type="button"
          disabled={isLoggingOut}
          onClick={() => startLogoutTransition(() => signOutAction())}
          className={`${rowClass} text-muted-foreground hover:text-destructive`}
        >
          <LogOut className="size-[18px]" strokeWidth={1.8} />
          {isLoggingOut ? '로그아웃 중...' : '로그아웃'}
        </button>
      </div>
    </div>
  )
}
