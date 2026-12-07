import type { BlockType, NotionBlock, PageDetail, PageSummary } from '@/lib/pages'
import type { Database } from '@/lib/supabase/database.types'
import { createSupabaseServerClient } from '@/lib/supabase/server'

type PageRow = Database['public']['Tables']['pages']['Row']

function toPageSummary(page: PageRow, editedBy: string): PageSummary {
  return {
    id: page.id,
    title: page.title,
    icon: page.icon,
    cover: page.cover,
    parentId: page.parent_id,
    favorite: page.favorite,
    isArchived: page.is_archived,
    sortOrder: page.sort_order,
    editedBy,
    updatedAt: page.updated_at,
  }
}

export async function getWorkspaceData(userId: string, userName: string) {
  const supabase = await createSupabaseServerClient()

  const { data: allPages, error } = await supabase
    .from('pages')
    .select('*')
    .eq('user_id', userId)
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: true })

  if (error || !allPages) {
    return { pages: [], archivedPages: [] }
  }

  const pages: PageSummary[] = []
  const archivedPages: PageSummary[] = []

  for (const p of allPages) {
    const summary = toPageSummary(p, userName)
    if (p.is_archived) {
      archivedPages.push(summary)
    } else {
      pages.push(summary)
    }
  }

  archivedPages.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())

  return { pages, archivedPages }
}

export async function getPageDetailForUser(
  userId: string,
  userName: string,
  pageId: string,
): Promise<PageDetail | null> {
  const supabase = await createSupabaseServerClient()

  const [{ data: page }, { data: blockRows }] = await Promise.all([
    supabase.from('pages').select('*').eq('id', pageId).eq('user_id', userId).maybeSingle(),
    supabase
      .from('blocks')
      .select('*')
      .eq('page_id', pageId)
      .eq('user_id', userId)
      .order('sort_order', { ascending: true }),
  ])

  if (!page) return null

  const blocks: NotionBlock[] = (blockRows ?? []).map((b) => ({
    id: b.id,
    type: b.type as BlockType,
    text: b.text,
    checked: b.checked,
    icon: b.icon,
    refPageId: b.ref_page_id,
    sortOrder: b.sort_order,
  }))

  return {
    ...toPageSummary(page, userName),
    blocks,
  }
}
