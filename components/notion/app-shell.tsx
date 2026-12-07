'use client'

import { createContext, useCallback, useContext, useEffect, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { createPageAction } from '@/app/actions/pages'
import type { AuthUser } from '@/lib/auth/types'
import type { BlockType, PageSummary } from '@/lib/pages'
import { ProfileDialog } from './profile-dialog'
import { SearchDialog } from './search-dialog'
import { Sidebar } from './sidebar'
import { TrashDialog } from './trash-dialog'

type SidebarContextValue = {
  open: boolean
  setOpen: (open: boolean) => void
}

export type SaveStatus = 'idle' | 'saving' | 'saved' | 'error'

type WorkspaceContextValue = {
  user: AuthUser
  pages: PageSummary[]
  archivedPages: PageSummary[]
  isCreatingPage: boolean
  createNewPage: (options?: { parentId?: string | null; initialBlockType?: BlockType }) => void
  openSearch: () => void
  openTrash: () => void
  openProfile: () => void
  saveStatus: SaveStatus
  setSaveStatus: (status: SaveStatus) => void
}

const SidebarContext = createContext<SidebarContextValue>({ open: true, setOpen: () => {} })
const WorkspaceContext = createContext<WorkspaceContextValue | null>(null)

export const useSidebar = () => useContext(SidebarContext)

export function useWorkspace() {
  const ctx = useContext(WorkspaceContext)
  if (!ctx) {
    throw new Error('useWorkspace must be used inside AppShell')
  }
  return ctx
}

export function AppShell({
  user,
  pages,
  archivedPages,
  children,
}: {
  user: AuthUser
  pages: PageSummary[]
  archivedPages: PageSummary[]
  children: React.ReactNode
}) {
  const router = useRouter()
  const [open, setOpen] = useState(true)
  const [searchOpen, setSearchOpen] = useState(false)
  const [trashOpen, setTrashOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('idle')
  const [isCreatingPage, startCreateTransition] = useTransition()

  const createNewPage = useCallback(
    (options?: { parentId?: string | null; initialBlockType?: BlockType }) => {
      startCreateTransition(async () => {
        const { pageId } = await createPageAction({
          parentId: options?.parentId ?? null,
          initialBlockType: options?.initialBlockType,
        })
        router.push(`/${pageId}`)
      })
    },
    [router],
  )

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && (e.key.toLowerCase() === 'k' || e.key.toLowerCase() === 'p')) {
        e.preventDefault()
        setSearchOpen((v) => !v)
      } else if ((e.metaKey || e.ctrlKey) && e.key === '\\') {
        e.preventDefault()
        setOpen((v) => !v)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  return (
    <WorkspaceContext.Provider
      value={{
        user,
        pages,
        archivedPages,
        isCreatingPage,
        createNewPage,
        openSearch: () => setSearchOpen(true),
        openTrash: () => setTrashOpen(true),
        openProfile: () => setProfileOpen(true),
        saveStatus,
        setSaveStatus,
      }}
    >
      <SidebarContext.Provider value={{ open, setOpen }}>
        <div className="flex h-dvh w-full overflow-hidden">
          <aside
            aria-label="사이드바"
            className={`shrink-0 overflow-hidden border-r border-sidebar-border bg-sidebar transition-[width] duration-200 ease-out ${
              open ? 'w-60' : 'w-0 border-r-0'
            }`}
          >
            <Sidebar />
          </aside>
          <div className="flex min-w-0 flex-1 flex-col">{children}</div>
        </div>

        <SearchDialog open={searchOpen} onClose={() => setSearchOpen(false)} pages={pages} />
        <TrashDialog open={trashOpen} onClose={() => setTrashOpen(false)} archivedPages={archivedPages} />
        <ProfileDialog open={profileOpen} onClose={() => setProfileOpen(false)} user={user} />
      </SidebarContext.Provider>
    </WorkspaceContext.Provider>
  )
}
