'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import {
  ArrowDown,
  ArrowUp,
  Check,
  CheckSquare,
  ChevronRight,
  Copy,
  FilePlus2,
  FileText,
  GripVertical,
  Heading1,
  Heading2,
  Heading3,
  Lightbulb,
  List,
  ListOrdered,
  Minus,
  Pilcrow,
  Plus,
  Quote,
  Trash2,
} from 'lucide-react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { pageTitle, type BlockType, type NotionBlock, type PageSummary } from '@/lib/pages'
import { cn } from '@/lib/utils'

export const BLOCK_TYPE_OPTIONS: {
  type: BlockType
  label: string
  icon: typeof Pilcrow
}[] = [
  { type: 'p', label: '텍스트', icon: Pilcrow },
  { type: 'h1', label: '제목 1', icon: Heading1 },
  { type: 'h2', label: '제목 2', icon: Heading2 },
  { type: 'h3', label: '제목 3', icon: Heading3 },
  { type: 'todo', label: '할 일 목록', icon: CheckSquare },
  { type: 'bullet', label: '글머리 기호 목록', icon: List },
  { type: 'numbered', label: '번호 매기기 목록', icon: ListOrdered },
  { type: 'quote', label: '인용', icon: Quote },
  { type: 'callout', label: '콜아웃', icon: Lightbulb },
  { type: 'toggle', label: '토글 목록', icon: ChevronRight },
  { type: 'divider', label: '구분선', icon: Minus },
]

function detectMarkdownShortcut(rawText: string): { type: BlockType; checked?: boolean; rest: string } | null {
  if (rawText.startsWith('# ')) return { type: 'h1', rest: rawText.slice(2) }
  if (rawText.startsWith('## ')) return { type: 'h2', rest: rawText.slice(3) }
  if (rawText.startsWith('### ')) return { type: 'h3', rest: rawText.slice(4) }
  if (rawText.startsWith('- ') || rawText.startsWith('* ')) return { type: 'bullet', rest: rawText.slice(2) }
  if (rawText.startsWith('1. ')) return { type: 'numbered', rest: rawText.slice(3) }
  if (rawText.startsWith('[] ') || rawText.startsWith('[ ] ')) {
    const offset = rawText.startsWith('[] ') ? 3 : 4
    return { type: 'todo', checked: false, rest: rawText.slice(offset) }
  }
  if (rawText.startsWith('[x] ')) return { type: 'todo', checked: true, rest: rawText.slice(4) }
  if (rawText.startsWith('> ')) return { type: 'quote', rest: rawText.slice(2) }
  if (rawText === '---') return { type: 'divider', rest: '' }
  return null
}

function Editable({
  blockId,
  text,
  disabled,
  className,
  placeholder,
  registerRef,
  onTextChange,
  onEnter,
  onBackspaceEmpty,
  onMarkdownConvert,
}: {
  blockId: string
  text: string
  disabled?: boolean
  className?: string
  placeholder?: string
  registerRef: (id: string, el: HTMLDivElement | null) => void
  onTextChange: (nextText: string) => void
  onEnter: () => void
  onBackspaceEmpty: () => void
  onMarkdownConvert: (target: { type: BlockType; checked?: boolean; rest: string }) => void
}) {
  const localRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    const el = localRef.current
    if (!el) return
    if (document.activeElement !== el && el.textContent !== text) {
      el.textContent = text
    }
  }, [text])

  return (
    <div
      ref={(el) => {
        localRef.current = el
        registerRef(blockId, el)
      }}
      contentEditable={!disabled}
      suppressContentEditableWarning
      spellCheck={false}
      data-placeholder={placeholder}
      onInput={(e) => {
        const current = e.currentTarget.textContent ?? ''
        const shortcut = detectMarkdownShortcut(current)
        if (shortcut) {
          e.currentTarget.textContent = shortcut.rest
          onMarkdownConvert(shortcut)
          return
        }
        onTextChange(current)
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
          e.preventDefault()
          onEnter()
        } else if (e.key === 'Backspace' && !e.nativeEvent.isComposing) {
          const current = e.currentTarget.textContent ?? ''
          if (current.length === 0) {
            e.preventDefault()
            onBackspaceEmpty()
          }
        }
      }}
      className={cn('min-w-0 flex-1 outline-none', className)}
    />
  )
}

export type BlockRowHandlers = {
  disabled?: boolean
  pagesById: Map<string, PageSummary>
  registerRef: (id: string, el: HTMLDivElement | null) => void
  onUpdateBlock: (id: string, patch: Partial<NotionBlock>, immediate?: boolean) => void
  onInsertBelow: (afterId: string, type: BlockType) => void
  onCreateChildPageBelow: (afterId: string) => void
  onEnterKey: (block: NotionBlock) => void
  onBackspaceEmpty: (block: NotionBlock) => void
  onDeleteBlock: (id: string) => void
  onDuplicateBlock: (id: string) => void
  onMoveBlock: (id: string, direction: 'up' | 'down') => void
}

function BlockContent({
  block,
  index,
  handlers,
}: {
  block: NotionBlock
  index: number
  handlers: BlockRowHandlers
}) {
  const [open, setOpen] = useState(false)

  const sharedEditableProps = {
    blockId: block.id,
    text: block.text,
    disabled: handlers.disabled,
    registerRef: handlers.registerRef,
    onTextChange: (nextText: string) => handlers.onUpdateBlock(block.id, { text: nextText }, false),
    onEnter: () => handlers.onEnterKey(block),
    onBackspaceEmpty: () => handlers.onBackspaceEmpty(block),
    onMarkdownConvert: (target: { type: BlockType; checked?: boolean; rest: string }) => {
      handlers.onUpdateBlock(
        block.id,
        {
          type: target.type,
          text: target.rest,
          ...(target.checked !== undefined ? { checked: target.checked } : {}),
          ...(target.type === 'callout' ? { icon: block.icon || '💡' } : {}),
        },
        true,
      )
    },
  }

  switch (block.type) {
    case 'h1':
      return <Editable {...sharedEditableProps} placeholder="제목 1" className="mt-6 text-[1.875em] font-bold leading-tight" />
    case 'h2':
      return <Editable {...sharedEditableProps} placeholder="제목 2" className="mt-5 text-[1.5em] font-semibold leading-tight" />
    case 'h3':
      return <Editable {...sharedEditableProps} placeholder="제목 3" className="mt-4 text-[1.25em] font-semibold leading-tight" />
    case 'p':
      return <Editable {...sharedEditableProps} placeholder="내용을 입력하거나 '# ', '- ', '[] ' 단축키를 사용해 보세요..." />
    case 'quote':
      return (
        <Editable
          {...sharedEditableProps}
          placeholder="인용문 입력..."
          className="my-1 border-l-[3px] border-foreground px-3.5 text-[1.05em]"
        />
      )
    case 'divider':
      return (
        <div className="flex h-[22px] flex-1 items-center">
          <hr className="w-full border-t border-border" />
        </div>
      )
    case 'bullet':
      return (
        <div className="flex flex-1 items-start">
          <span aria-hidden className="flex h-6 w-6 shrink-0 items-center justify-center text-[1.4em] leading-none">
            •
          </span>
          <Editable {...sharedEditableProps} placeholder="목록" />
        </div>
      )
    case 'numbered':
      return (
        <div className="flex flex-1 items-start">
          <span aria-hidden className="flex h-6 w-6 shrink-0 items-center justify-center">
            {index}.
          </span>
          <Editable {...sharedEditableProps} placeholder="목록" />
        </div>
      )
    case 'todo':
      return (
        <div className="flex flex-1 items-start">
          <span className="flex h-6 w-6 shrink-0 items-center justify-center">
            <button
              type="button"
              role="checkbox"
              disabled={handlers.disabled}
              aria-checked={block.checked}
              aria-label={block.text || '할 일'}
              onClick={() => handlers.onUpdateBlock(block.id, { checked: !block.checked }, true)}
              className={cn(
                'flex size-4 items-center justify-center rounded-[3px] border-[1.5px] transition-colors',
                block.checked ? 'border-primary bg-primary text-primary-foreground' : 'border-foreground/80 hover:bg-hover',
              )}
            >
              {block.checked && <Check className="size-3" strokeWidth={3} />}
            </button>
          </span>
          <Editable
            {...sharedEditableProps}
            placeholder="할 일"
            className={cn(block.checked && 'text-faint line-through decoration-foreground/30')}
          />
        </div>
      )
    case 'callout':
      return (
        <div className="my-1 flex flex-1 gap-2 rounded-md bg-muted px-4 py-3.5 pl-3">
          <button
            type="button"
            disabled={handlers.disabled}
            onClick={() => {
              const icons = ['💡', '📌', '🔥', '✅', '⚠️', '🚀']
              const next = icons[(icons.indexOf(block.icon || '💡') + 1) % icons.length]
              handlers.onUpdateBlock(block.id, { icon: next }, true)
            }}
            title="클릭하여 아이콘 변경"
            className="flex h-6 w-6 shrink-0 items-center justify-center rounded-sm text-xl leading-none hover:bg-hover"
          >
            {block.icon || '💡'}
          </button>
          <Editable {...sharedEditableProps} placeholder="콜아웃 내용 입력..." />
        </div>
      )
    case 'toggle':
      return (
        <div className="flex flex-1 flex-col">
          <div className="flex items-start">
            <button
              type="button"
              aria-expanded={open}
              aria-label={open ? '접기' : '펼치기'}
              onClick={() => setOpen((v) => !v)}
              className="flex h-6 w-6 shrink-0 items-center justify-center rounded-sm hover:bg-hover"
            >
              <ChevronRight className={cn('size-4 transition-transform', open && 'rotate-90')} />
            </button>
            <Editable {...sharedEditableProps} placeholder="토글 제목" />
          </div>
          {open && <p className="py-1 pl-6 text-sm text-faint">토글 세부 항목입니다.</p>}
        </div>
      )
    case 'page': {
      const linked = block.refPageId ? handlers.pagesById.get(block.refPageId) : undefined
      if (!linked) {
        return (
          <div className="flex flex-1 items-center gap-1.5 py-0.5 text-sm text-faint">
            <FileText className="size-4" />
            <span>삭제되었거나 휴지통에 있는 하위 페이지</span>
          </div>
        )
      }
      return (
        <Link
          href={`/${linked.id}`}
          className="-mx-0.5 flex flex-1 items-center gap-1.5 rounded-sm px-1 py-0.5 hover:bg-hover"
        >
          <span className="flex h-6 w-6 items-center justify-center text-lg leading-none">
            {linked.icon ?? <FileText className="size-[18px] text-muted-foreground" />}
          </span>
          <span className="border-b border-foreground/20 font-medium leading-tight">{pageTitle(linked)}</span>
        </Link>
      )
    }
  }
}

export function BlockRow({
  block,
  index,
  isFirst,
  isLast,
  handlers,
}: {
  block: NotionBlock
  index: number
  isFirst: boolean
  isLast: boolean
  handlers: BlockRowHandlers
}) {
  return (
    <div className="group/block relative flex items-start py-[3px] leading-6">
      {!handlers.disabled && (
        <div
          className={cn(
            'absolute -left-12 flex items-center gap-0.5 opacity-0 transition-opacity group-hover/block:opacity-100 has-[[data-popup-open]]:opacity-100',
            block.type === 'h1'
              ? 'top-[28px]'
              : block.type === 'h2'
                ? 'top-[24px]'
                : block.type === 'h3'
                  ? 'top-[19px]'
                  : 'top-[3px]',
          )}
        >
          <DropdownMenu>
            <DropdownMenuTrigger
              aria-label="아래에 블록 추가"
              className="flex size-6 items-center justify-center rounded-sm text-faint hover:bg-hover data-[popup-open]:bg-hover"
            >
              <Plus className="size-4" />
            </DropdownMenuTrigger>
            <DropdownMenuContent side="bottom" align="start" className="w-52 rounded-lg p-1 shadow-lg">
              <DropdownMenuGroup>
                <DropdownMenuLabel>블록 추가</DropdownMenuLabel>
                {BLOCK_TYPE_OPTIONS.map(({ type, label, icon: Icon }) => (
                  <DropdownMenuItem
                    key={type}
                    onClick={() => handlers.onInsertBelow(block.id, type)}
                    className="h-7 gap-2 rounded-md px-2 text-sm"
                  >
                    <Icon className="size-4 text-muted-foreground" />
                    {label}
                  </DropdownMenuItem>
                ))}
                <DropdownMenuSeparator className="my-1 bg-border" />
                <DropdownMenuItem
                  onClick={() => handlers.onCreateChildPageBelow(block.id)}
                  className="h-7 gap-2 rounded-md px-2 text-sm"
                >
                  <FilePlus2 className="size-4 text-muted-foreground" />
                  하위 페이지 만들기
                </DropdownMenuItem>
              </DropdownMenuGroup>
            </DropdownMenuContent>
          </DropdownMenu>

          <DropdownMenu>
            <DropdownMenuTrigger
              aria-label="블록 메뉴"
              className="flex h-6 w-[18px] items-center justify-center rounded-sm text-faint hover:bg-hover data-[popup-open]:bg-hover"
            >
              <GripVertical className="size-4" />
            </DropdownMenuTrigger>
            <DropdownMenuContent side="bottom" align="start" className="w-52 rounded-lg p-1 shadow-lg">
              {block.type !== 'page' && (
                <>
                  <DropdownMenuGroup>
                    <DropdownMenuLabel>전환</DropdownMenuLabel>
                    {BLOCK_TYPE_OPTIONS.filter((o) => o.type !== block.type).map(({ type, label, icon: Icon }) => (
                      <DropdownMenuItem
                        key={type}
                        onClick={() =>
                          handlers.onUpdateBlock(
                            block.id,
                            {
                              type,
                              ...(type === 'callout' ? { icon: block.icon || '💡' } : {}),
                            },
                            true,
                          )
                        }
                        className="h-7 gap-2 rounded-md px-2 text-sm"
                      >
                        <Icon className="size-4 text-muted-foreground" />
                        {label}
                      </DropdownMenuItem>
                    ))}
                  </DropdownMenuGroup>
                  <DropdownMenuSeparator className="my-1 bg-border" />
                </>
              )}
              <DropdownMenuItem
                disabled={isFirst}
                onClick={() => handlers.onMoveBlock(block.id, 'up')}
                className="h-7 gap-2 rounded-md px-2 text-sm"
              >
                <ArrowUp className="size-4 text-muted-foreground" />
                위로 이동
              </DropdownMenuItem>
              <DropdownMenuItem
                disabled={isLast}
                onClick={() => handlers.onMoveBlock(block.id, 'down')}
                className="h-7 gap-2 rounded-md px-2 text-sm"
              >
                <ArrowDown className="size-4 text-muted-foreground" />
                아래로 이동
              </DropdownMenuItem>
              {block.type !== 'page' && (
                <DropdownMenuItem
                  onClick={() => handlers.onDuplicateBlock(block.id)}
                  className="h-7 gap-2 rounded-md px-2 text-sm"
                >
                  <Copy className="size-4 text-muted-foreground" />
                  블록 복제
                </DropdownMenuItem>
              )}
              <DropdownMenuSeparator className="my-1 bg-border" />
              <DropdownMenuItem
                variant="destructive"
                onClick={() => handlers.onDeleteBlock(block.id)}
                className="h-7 gap-2 rounded-md px-2 text-sm"
              >
                <Trash2 className="size-4" />
                삭제
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      )}
      <BlockContent block={block} index={index} handlers={handlers} />
    </div>
  )
}
