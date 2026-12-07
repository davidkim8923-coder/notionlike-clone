export type BlockType =
  | 'p'
  | 'h1'
  | 'h2'
  | 'h3'
  | 'bullet'
  | 'numbered'
  | 'todo'
  | 'quote'
  | 'callout'
  | 'toggle'
  | 'divider'
  | 'page'

export type NotionBlock = {
  id: string
  type: BlockType
  text: string
  checked: boolean
  icon?: string | null
  refPageId?: string | null
  sortOrder: number
}

export type PageSummary = {
  id: string
  title: string
  icon?: string | null
  cover?: string | null
  parentId?: string | null
  favorite: boolean
  isArchived: boolean
  sortOrder: number
  editedBy: string
  updatedAt: string // ISO string
}

export type PageDetail = PageSummary & {
  blocks: NotionBlock[]
}

export const PRESET_ICONS = [
  '👋',
  '📝',
  '💡',
  '📌',
  '🚀',
  '✅',
  '📚',
  '🎨',
  '✈️',
  '🗓️',
  '💻',
  '🔥',
  '⭐',
  '🎯',
  '📂',
  '🧠',
]

export const PRESET_COVERS = [
  { label: '파도', url: '/covers/wave.png' },
  { label: '제주', url: '/covers/jeju.png' },
  { label: '새벽 노을', url: '/covers/dawn.svg' },
  { label: '포레스트', url: '/covers/forest.svg' },
]

export const pageTitle = (page: { title?: string | null }) => page.title?.trim() || '새 페이지'

export function getChildrenFromList(pages: PageSummary[], parentId?: string | null) {
  const normalized = parentId ?? null
  return pages.filter((p) => (p.parentId ?? null) === normalized)
}

export function getBreadcrumbFromList(pages: PageSummary[], id: string): PageSummary[] {
  const byId = new Map(pages.map((p) => [p.id, p]))
  const trail: PageSummary[] = []
  const visited = new Set<string>()
  let current = byId.get(id)
  while (current && !visited.has(current.id)) {
    visited.add(current.id)
    trail.unshift(current)
    current = current.parentId ? byId.get(current.parentId) : undefined
  }
  return trail
}

export function formatRelativeTime(isoDate: string): string {
  const target = new Date(isoDate).getTime()
  if (Number.isNaN(target)) return '방금 전'
  const diffSec = Math.max(0, Math.floor((Date.now() - target) / 1000))
  if (diffSec < 45) return '방금 전'
  const diffMin = Math.floor(diffSec / 60)
  if (diffMin < 60) return `${diffMin}분 전`
  const diffHour = Math.floor(diffMin / 60)
  if (diffHour < 24) return `${diffHour}시간 전`
  const diffDay = Math.floor(diffHour / 24)
  if (diffDay === 1) return '어제'
  if (diffDay < 7) return `${diffDay}일 전`
  const diffWeek = Math.floor(diffDay / 7)
  if (diffWeek < 5) return `${diffWeek}주 전`
  return new Date(isoDate).toLocaleDateString('ko-KR', { timeZone: 'Asia/Seoul' })
}
