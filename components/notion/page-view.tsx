'use client'

import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from 'react'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import {
  CheckSquare,
  FilePlus2,
  FileText,
  Heading1,
  Image as ImageIcon,
  Lightbulb,
  List,
  Plus,
  Quote,
  RotateCcw,
  Smile,
  Trash2,
  X,
} from 'lucide-react'
import {
  createPageAction,
  permanentlyDeletePageAction,
  restorePageAction,
  savePageBlocksAction,
  updatePageMetaAction,
} from '@/app/actions/pages'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  PRESET_COVERS,
  PRESET_ICONS,
  type BlockType,
  type NotionBlock,
  type PageDetail,
} from '@/lib/pages'
import { useWorkspace } from './app-shell'
import { BlockRow, type BlockRowHandlers } from './block'
import { PageTitle } from './page-title'

function numberedIndex(blocks: NotionBlock[], i: number) {
  let n = 1
  for (let j = i - 1; j >= 0 && blocks[j].type === 'numbered'; j--) n++
  return n
}

function makeBlock(type: BlockType = 'p', text = ''): NotionBlock {
  return {
    id: crypto.randomUUID(),
    type,
    text,
    checked: false,
    icon: type === 'callout' ? '💡' : null,
    refPageId: null,
    sortOrder: 0,
  }
}

const starters: { icon: typeof FileText; label: string; type: BlockType }[] = [
  { icon: FileText, label: '빈 텍스트로 시작', type: 'p' },
  { icon: CheckSquare, label: '할 일 목록', type: 'todo' },
  { icon: List, label: '글머리 기호 목록', type: 'bullet' },
  { icon: Heading1, label: '큰 제목 (H1)', type: 'h1' },
  { icon: Lightbulb, label: '콜아웃 메모', type: 'callout' },
  { icon: Quote, label: '인용문', type: 'quote' },
]

export function PageView({ page }: { page: PageDetail }) {
  const router = useRouter()
  const { pages, setSaveStatus } = useWorkspace()

  const [title, setTitle] = useState(page.title)
  const [icon, setIcon] = useState<string | null>(page.icon ?? null)
  const [cover, setCover] = useState<string | null>(page.cover ?? null)
  const [blocks, setBlocks] = useState<NotionBlock[]>(page.blocks)
  const [isArchivePending, startArchiveTransition] = useTransition()

  const blockRefs = useRef<Map<string, HTMLDivElement>>(new Map())
  const pendingFocusRef = useRef<{ id: string; toEnd?: boolean } | null>(null)
  const blocksTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const titleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const pagesById = useMemo(() => new Map(pages.map((p) => [p.id, p])), [pages])

  useEffect(() => {
    setSaveStatus('idle')
    return () => {
      if (blocksTimerRef.current) clearTimeout(blocksTimerRef.current)
      if (titleTimerRef.current) clearTimeout(titleTimerRef.current)
    }
  }, [page.id, setSaveStatus])

  // 블록 추가/삭제 직후 자연스럽게 포커스를 이동합니다.
  useEffect(() => {
    const target = pendingFocusRef.current
    if (!target) return
    const el = blockRefs.current.get(target.id)
    if (!el) return
    pendingFocusRef.current = null
    el.focus()
    if (target.toEnd && el.firstChild) {
      const range = document.createRange()
      const sel = window.getSelection()
      range.selectNodeContents(el)
      range.collapse(false)
      sel?.removeAllRanges()
      sel?.addRange(range)
    }
  }, [blocks])

  const registerRef = useCallback((id: string, el: HTMLDivElement | null) => {
    if (el) {
      blockRefs.current.set(id, el)
    } else {
      blockRefs.current.delete(id)
    }
  }, [])

  const persistBlocks = useCallback(
    (nextBlocks: NotionBlock[], immediate = false) => {
      if (blocksTimerRef.current) clearTimeout(blocksTimerRef.current)
      setSaveStatus('saving')
      const runSave = async () => {
        try {
          await savePageBlocksAction(page.id, nextBlocks)
          setSaveStatus('saved')
        } catch {
          setSaveStatus('error')
        }
      }
      if (immediate) {
        void runSave()
      } else {
        blocksTimerRef.current = setTimeout(runSave, 450)
      }
    },
    [page.id, setSaveStatus],
  )

  const handleTitleChange = (nextTitle: string) => {
    setTitle(nextTitle)
    if (titleTimerRef.current) clearTimeout(titleTimerRef.current)
    setSaveStatus('saving')
    titleTimerRef.current = setTimeout(async () => {
      try {
        await updatePageMetaAction(page.id, { title: nextTitle })
        setSaveStatus('saved')
        router.refresh()
      } catch {
        setSaveStatus('error')
      }
    }, 450)
  }

  const handleIconUpdate = async (nextIcon: string | null) => {
    setIcon(nextIcon)
    setSaveStatus('saving')
    await updatePageMetaAction(page.id, { icon: nextIcon })
    setSaveStatus('saved')
    router.refresh()
  }

  const handleCoverUpdate = async (nextCover: string | null) => {
    setCover(nextCover)
    setSaveStatus('saving')
    await updatePageMetaAction(page.id, { cover: nextCover })
    setSaveStatus('saved')
    router.refresh()
  }

  const insertStarterBlock = (type: BlockType) => {
    const first = makeBlock(type)
    pendingFocusRef.current = { id: first.id }
    const next = [first]
    setBlocks(next)
    persistBlocks(next, true)
  }

  const handlers: BlockRowHandlers = {
    disabled: page.isArchived,
    pagesById,
    registerRef,
    onUpdateBlock: (id, patch, immediate = false) => {
      setBlocks((prev) => {
        const next = prev.map((b) => (b.id === id ? { ...b, ...patch } : b))
        persistBlocks(next, immediate)
        return next
      })
    },
    onInsertBelow: (afterId, type) => {
      const created = makeBlock(type)
      if (type !== 'divider') {
        pendingFocusRef.current = { id: created.id }
      }
      setBlocks((prev) => {
        const idx = prev.findIndex((b) => b.id === afterId)
        const next = [...prev.slice(0, idx + 1), created, ...prev.slice(idx + 1)]
        persistBlocks(next, true)
        return next
      })
    },
    onCreateChildPageBelow: async (_afterId) => {
      const { pageId } = await createPageAction({ parentId: page.id })
      router.push(`/${pageId}`)
    },
    onEnterKey: (block) => {
      // 빈 목록 블록에서 Enter 입력 시 일반 문단('p')으로 전환
      if ((block.type === 'bullet' || block.type === 'numbered' || block.type === 'todo') && block.text.trim() === '') {
        setBlocks((prev) => {
          const next = prev.map((b) => (b.id === block.id ? { ...b, type: 'p' as BlockType } : b))
          persistBlocks(next, true)
          return next
        })
        return
      }
      const nextType: BlockType =
        block.type === 'bullet' || block.type === 'numbered' || block.type === 'todo' ? block.type : 'p'
      const created = makeBlock(nextType)
      pendingFocusRef.current = { id: created.id }
      setBlocks((prev) => {
        const idx = prev.findIndex((b) => b.id === block.id)
        const next = [...prev.slice(0, idx + 1), created, ...prev.slice(idx + 1)]
        persistBlocks(next, true)
        return next
      })
    },
    onBackspaceEmpty: (block) => {
      if (block.type !== 'p') {
        setBlocks((prev) => {
          const next = prev.map((b) => (b.id === block.id ? { ...b, type: 'p' as BlockType } : b))
          persistBlocks(next, true)
          return next
        })
        return
      }
      setBlocks((prev) => {
        const idx = prev.findIndex((b) => b.id === block.id)
        if (idx > 0) {
          const prevBlock = prev[idx - 1]
          if (prevBlock.type !== 'divider' && prevBlock.type !== 'page') {
            pendingFocusRef.current = { id: prevBlock.id, toEnd: true }
          }
        }
        const next = prev.filter((b) => b.id !== block.id)
        persistBlocks(next, true)
        return next
      })
    },
    onDeleteBlock: (id) => {
      setBlocks((prev) => {
        const next = prev.filter((b) => b.id !== id)
        persistBlocks(next, true)
        return next
      })
    },
    onDuplicateBlock: (id) => {
      setBlocks((prev) => {
        const idx = prev.findIndex((b) => b.id === id)
        if (idx === -1) return prev
        const copy: NotionBlock = {
          ...prev[idx],
          id: crypto.randomUUID(),
        }
        pendingFocusRef.current = { id: copy.id, toEnd: true }
        const next = [...prev.slice(0, idx + 1), copy, ...prev.slice(idx + 1)]
        persistBlocks(next, true)
        return next
      })
    },
    onMoveBlock: (id, direction) => {
      setBlocks((prev) => {
        const idx = prev.findIndex((b) => b.id === id)
        if (idx === -1) return prev
        const swapIdx = direction === 'up' ? idx - 1 : idx + 1
        if (swapIdx < 0 || swapIdx >= prev.length) return prev
        const next = [...prev]
        ;[next[idx], next[swapIdx]] = [next[swapIdx], next[idx]]
        persistBlocks(next, true)
        return next
      })
    },
  }

  const hoverControl =
    'flex h-7 items-center gap-1.5 rounded-md px-2 text-sm text-faint hover:bg-hover hover:text-muted-foreground'

  return (
    <article className="pb-[30vh]">
      {page.isArchived && (
        <div className="flex flex-wrap items-center justify-center gap-3 bg-destructive px-4 py-2 text-sm font-medium text-white">
          <span>이 페이지는 휴지통에 보관되어 있습니다.</span>
          <button
            type="button"
            disabled={isArchivePending}
            onClick={() =>
              startArchiveTransition(async () => {
                await restorePageAction(page.id)
                router.refresh()
              })
            }
            className="flex items-center gap-1 rounded-md border border-white/50 bg-white/15 px-2.5 py-1 text-xs hover:bg-white/25"
          >
            <RotateCcw className="size-3.5" />
            페이지 복원
          </button>
          <button
            type="button"
            disabled={isArchivePending}
            onClick={() => {
              if (!window.confirm('이 페이지를 영구 삭제할까요? 되돌릴 수 없습니다.')) return
              startArchiveTransition(async () => {
                await permanentlyDeletePageAction(page.id)
                router.push('/')
                router.refresh()
              })
            }}
            className="flex items-center gap-1 rounded-md border border-white/50 bg-white/15 px-2.5 py-1 text-xs hover:bg-white/25"
          >
            <Trash2 className="size-3.5" />
            영구 삭제
          </button>
        </div>
      )}

      {cover ? (
        <div className="group/cover relative h-[30vh] max-h-72 min-h-40 w-full">
          <Image src={cover} alt="" fill priority sizes="100vw" className="object-cover" />
          {!page.isArchived && (
            <div className="absolute right-4 bottom-3 flex overflow-hidden rounded-md bg-background/90 text-xs text-muted-foreground opacity-0 shadow-sm transition-opacity group-hover/cover:opacity-100 has-[[data-popup-open]]:opacity-100">
              <DropdownMenu>
                <DropdownMenuTrigger className="px-2.5 py-1 hover:bg-hover">커버 변경</DropdownMenuTrigger>
                <DropdownMenuContent side="bottom" align="end" className="w-48 rounded-lg p-1 shadow-lg">
                  {PRESET_COVERS.map((c) => (
                    <DropdownMenuItem
                      key={c.url}
                      onClick={() => handleCoverUpdate(c.url)}
                      className="h-7 rounded-md px-2 text-sm"
                    >
                      {c.label}
                    </DropdownMenuItem>
                  ))}
                  <DropdownMenuSeparator className="my-1 bg-border" />
                  <DropdownMenuItem
                    variant="destructive"
                    onClick={() => handleCoverUpdate(null)}
                    className="h-7 rounded-md px-2 text-sm"
                  >
                    커버 제거
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          )}
        </div>
      ) : (
        <div className="h-20" />
      )}

      <div className="mx-auto w-full max-w-[900px] px-6 md:px-24">
        <div className="group/header relative">
          {icon && (
            <DropdownMenu>
              <DropdownMenuTrigger
                disabled={page.isArchived}
                aria-label="아이콘 변경"
                className={`flex size-[78px] items-center justify-center rounded-md text-[70px] leading-none hover:bg-hover ${
                  cover ? 'relative z-10 -mt-[42px]' : 'mt-0'
                }`}
              >
                {icon}
              </DropdownMenuTrigger>
              <DropdownMenuContent side="bottom" align="start" className="w-64 rounded-lg p-2 shadow-lg">
                <div className="grid grid-cols-8 gap-1">
                  {PRESET_ICONS.map((emoji) => (
                    <button
                      key={emoji}
                      type="button"
                      onClick={() => handleIconUpdate(emoji)}
                      className="flex size-7 items-center justify-center rounded-md text-lg hover:bg-hover"
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
                <DropdownMenuSeparator className="my-1.5 bg-border" />
                <DropdownMenuItem
                  variant="destructive"
                  onClick={() => handleIconUpdate(null)}
                  className="h-7 gap-1.5 rounded-md px-2 text-xs"
                >
                  <X className="size-3.5" />
                  아이콘 제거
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}

          {!page.isArchived && (
            <div className="flex h-10 items-end gap-0.5 pb-1 opacity-0 transition-opacity group-hover/header:opacity-100 focus-within:opacity-100 has-[[data-popup-open]]:opacity-100">
              {!icon && (
                <button
                  type="button"
                  onClick={() => handleIconUpdate(PRESET_ICONS[Math.floor(Math.random() * PRESET_ICONS.length)])}
                  className={hoverControl}
                >
                  <Smile className="size-4" />
                  아이콘 추가
                </button>
              )}
              {!cover && (
                <button type="button" onClick={() => handleCoverUpdate(PRESET_COVERS[0].url)} className={hoverControl}>
                  <ImageIcon className="size-4" />
                  커버 추가
                </button>
              )}
              <button
                type="button"
                onClick={async () => {
                  const { pageId } = await createPageAction({ parentId: page.id })
                  router.push(`/${pageId}`)
                }}
                className={hoverControl}
              >
                <FilePlus2 className="size-4" />
                하위 페이지 추가
              </button>
            </div>
          )}

          <PageTitle
            title={title}
            disabled={page.isArchived}
            onChange={handleTitleChange}
            onPressEnter={() => {
              if (blocks.length === 0) {
                insertStarterBlock('p')
              } else {
                const firstEditable = blocks.find((b) => b.type !== 'divider' && b.type !== 'page')
                if (firstEditable) {
                  blockRefs.current.get(firstEditable.id)?.focus()
                }
              }
            }}
          />
        </div>

        <div className="mt-2 text-base text-foreground">
          {blocks.length > 0 ? (
            <>
              {blocks.map((block, i) => (
                <BlockRow
                  key={block.id}
                  block={block}
                  index={numberedIndex(blocks, i)}
                  isFirst={i === 0}
                  isLast={i === blocks.length - 1}
                  handlers={handlers}
                />
              ))}
              {!page.isArchived && (
                <button
                  type="button"
                  onClick={() => {
                    const created = makeBlock('p')
                    pendingFocusRef.current = { id: created.id }
                    const next = [...blocks, created]
                    setBlocks(next)
                    persistBlocks(next, true)
                  }}
                  className="mt-2 flex h-9 w-full items-center gap-1.5 rounded-md px-1 text-sm text-faint opacity-0 transition-opacity hover:bg-hover hover:opacity-100 focus:opacity-100"
                >
                  <Plus className="size-4" />
                  클릭하여 아래에 새 블록 추가
                </button>
              )}
            </>
          ) : (
            <div className="flex flex-col gap-1">
              <button
                type="button"
                disabled={page.isArchived}
                onClick={() => insertStarterBlock('p')}
                className="py-1 text-left leading-6 text-faint hover:text-muted-foreground"
              >
                여기를 클릭하거나 제목에서 Enter 키를 눌러 입력을 시작하세요...
              </button>
              {!page.isArchived && (
                <>
                  <p className="mt-6 mb-1 text-xs font-medium text-muted-foreground">빠른 블록으로 시작하기</p>
                  <ul className="flex flex-col">
                    {starters.map(({ icon: Icon, label, type }) => (
                      <li key={label}>
                        <button
                          type="button"
                          onClick={() => insertStarterBlock(type)}
                          className="-mx-2 flex h-8 w-full items-center gap-2 rounded-md px-2 text-sm text-muted-foreground hover:bg-hover hover:text-foreground"
                        >
                          <Icon className="size-[18px]" strokeWidth={1.8} />
                          {label}
                        </button>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </article>
  )
}
