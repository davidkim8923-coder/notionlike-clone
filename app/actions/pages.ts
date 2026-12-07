'use server'

import { revalidatePath } from 'next/cache'
import { requireUser } from '@/lib/auth'
import type { BlockType, NotionBlock } from '@/lib/pages'
import { createSupabaseServerClient } from '@/lib/supabase/server'

export async function createPageAction(input?: {
  parentId?: string | null
  title?: string
  icon?: string | null
  initialBlockType?: BlockType
}) {
  const user = await requireUser()
  const supabase = await createSupabaseServerClient()
  const parentId = input?.parentId ?? null

  if (parentId) {
    const { data: parent } = await supabase
      .from('pages')
      .select('id')
      .eq('id', parentId)
      .eq('user_id', user.id)
      .eq('is_archived', false)
      .maybeSingle()

    if (!parent) {
      throw new Error('상위 페이지를 찾을 수 없습니다.')
    }
  }

  let siblingQuery = supabase
    .from('pages')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', user.id)
    .eq('is_archived', false)

  siblingQuery = parentId ? siblingQuery.eq('parent_id', parentId) : siblingQuery.is('parent_id', null)
  const { count: siblingCount } = await siblingQuery

  const { data: created, error: createErr } = await supabase
    .from('pages')
    .insert({
      user_id: user.id,
      parent_id: parentId,
      title: input?.title ?? '',
      icon: input?.icon ?? null,
      sort_order: siblingCount ?? 0,
    })
    .select('id, title')
    .single()

  if (createErr || !created) {
    throw new Error(createErr?.message || '페이지 생성에 실패했습니다.')
  }

  if (input?.initialBlockType) {
    await supabase.from('blocks').insert({
      page_id: created.id,
      user_id: user.id,
      type: input.initialBlockType,
      text: '',
      checked: false,
      icon: input.initialBlockType === 'callout' ? '💡' : null,
      sort_order: 0,
    })
  }

  if (parentId) {
    const { count: parentBlockCount } = await supabase
      .from('blocks')
      .select('id', { count: 'exact', head: true })
      .eq('page_id', parentId)
      .eq('user_id', user.id)

    await supabase.from('blocks').insert({
      page_id: parentId,
      user_id: user.id,
      type: 'page',
      text: created.title,
      ref_page_id: created.id,
      sort_order: parentBlockCount ?? 0,
    })
  }

  revalidatePath('/', 'layout')
  return { pageId: created.id }
}

export async function updatePageMetaAction(
  pageId: string,
  patch: {
    title?: string
    icon?: string | null
    cover?: string | null
    favorite?: boolean
  },
) {
  const user = await requireUser()
  const supabase = await createSupabaseServerClient()

  const { error } = await supabase
    .from('pages')
    .update({
      ...(patch.title !== undefined ? { title: patch.title } : {}),
      ...(patch.icon !== undefined ? { icon: patch.icon } : {}),
      ...(patch.cover !== undefined ? { cover: patch.cover } : {}),
      ...(patch.favorite !== undefined ? { favorite: patch.favorite } : {}),
    })
    .eq('id', pageId)
    .eq('user_id', user.id)

  if (error) {
    throw new Error(error.message)
  }

  revalidatePath('/', 'layout')
  return { ok: true }
}

export async function savePageBlocksAction(pageId: string, blocks: NotionBlock[]) {
  const user = await requireUser()
  const supabase = await createSupabaseServerClient()

  const { data: existingPage } = await supabase
    .from('pages')
    .select('id')
    .eq('id', pageId)
    .eq('user_id', user.id)
    .maybeSingle()

  if (!existingPage) {
    throw new Error('페이지를 찾을 수 없거나 권한이 없습니다.')
  }

  const { data: currentRows } = await supabase
    .from('blocks')
    .select('id')
    .eq('page_id', pageId)
    .eq('user_id', user.id)

  const incomingIds = new Set(blocks.map((b) => b.id))
  const removedIds = (currentRows ?? []).map((r) => r.id).filter((id) => !incomingIds.has(id))

  if (removedIds.length > 0) {
    const { error: delErr } = await supabase
      .from('blocks')
      .delete()
      .in('id', removedIds)
      .eq('user_id', user.id)
    if (delErr) throw new Error(delErr.message)
  }

  if (blocks.length > 0) {
    const upsertRows = blocks.map((b, index) => ({
      id: b.id,
      page_id: pageId,
      user_id: user.id,
      type: b.type,
      text: b.text ?? '',
      checked: Boolean(b.checked),
      icon: b.icon ?? null,
      ref_page_id: b.refPageId ?? null,
      sort_order: index,
    }))

    const { error: upsertErr } = await supabase
      .from('blocks')
      .upsert(upsertRows, { onConflict: 'id' })
    if (upsertErr) throw new Error(upsertErr.message)
  }

  const nowIso = new Date().toISOString()
  await supabase
    .from('pages')
    .update({ updated_at: nowIso })
    .eq('id', pageId)
    .eq('user_id', user.id)

  revalidatePath('/', 'layout')
  return { ok: true, updatedAt: nowIso }
}

export async function duplicatePageAction(pageId: string) {
  const user = await requireUser()
  const supabase = await createSupabaseServerClient()

  const [{ data: original }, { data: origBlocks }] = await Promise.all([
    supabase.from('pages').select('*').eq('id', pageId).eq('user_id', user.id).maybeSingle(),
    supabase
      .from('blocks')
      .select('*')
      .eq('page_id', pageId)
      .eq('user_id', user.id)
      .order('sort_order', { ascending: true }),
  ])

  if (!original) {
    throw new Error('원본 페이지를 찾을 수 없습니다.')
  }

  let siblingQuery = supabase
    .from('pages')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', user.id)
    .eq('is_archived', false)
  siblingQuery = original.parent_id
    ? siblingQuery.eq('parent_id', original.parent_id)
    : siblingQuery.is('parent_id', null)
  const { count: siblingCount } = await siblingQuery

  const baseTitle = original.title.trim() || '새 페이지'
  const { data: copy, error: copyErr } = await supabase
    .from('pages')
    .insert({
      user_id: user.id,
      parent_id: original.parent_id,
      title: `${baseTitle} (복사본)`,
      icon: original.icon,
      cover: original.cover,
      favorite: false,
      sort_order: siblingCount ?? 0,
    })
    .select('id')
    .single()

  if (copyErr || !copy) {
    throw new Error(copyErr?.message || '페이지 복제에 실패했습니다.')
  }

  const copyableBlocks = (origBlocks ?? []).filter((b) => b.type !== 'page')
  if (copyableBlocks.length > 0) {
    await supabase.from('blocks').insert(
      copyableBlocks.map((b, idx) => ({
        page_id: copy.id,
        user_id: user.id,
        type: b.type,
        text: b.text,
        checked: b.checked,
        icon: b.icon,
        ref_page_id: null,
        sort_order: idx,
      })),
    )
  }

  revalidatePath('/', 'layout')
  return { pageId: copy.id }
}

async function collectDescendantIds(
  supabase: Awaited<ReturnType<typeof createSupabaseServerClient>>,
  userId: string,
  rootId: string,
): Promise<string[]> {
  const { data: all } = await supabase.from('pages').select('id, parent_id').eq('user_id', userId)

  const childrenByParent = new Map<string, string[]>()
  for (const p of all ?? []) {
    if (!p.parent_id) continue
    const arr = childrenByParent.get(p.parent_id) ?? []
    arr.push(p.id)
    childrenByParent.set(p.parent_id, arr)
  }

  const collected: string[] = []
  const queue = [rootId]
  const seen = new Set<string>()
  while (queue.length > 0) {
    const cur = queue.shift()!
    if (seen.has(cur)) continue
    seen.add(cur)
    collected.push(cur)
    for (const childId of childrenByParent.get(cur) ?? []) {
      queue.push(childId)
    }
  }
  return collected
}

export async function archivePageAction(pageId: string) {
  const user = await requireUser()
  const supabase = await createSupabaseServerClient()

  const ids = await collectDescendantIds(supabase, user.id, pageId)
  const { error } = await supabase
    .from('pages')
    .update({ is_archived: true, favorite: false })
    .in('id', ids)
    .eq('user_id', user.id)

  if (error) throw new Error(error.message)

  revalidatePath('/', 'layout')
  return { ok: true, archivedIds: ids }
}

export async function restorePageAction(pageId: string) {
  const user = await requireUser()
  const supabase = await createSupabaseServerClient()

  const { data: page } = await supabase
    .from('pages')
    .select('id, parent_id')
    .eq('id', pageId)
    .eq('user_id', user.id)
    .maybeSingle()

  if (!page) throw new Error('페이지를 찾을 수 없습니다.')

  let nextParentId = page.parent_id
  if (nextParentId) {
    const { data: parent } = await supabase
      .from('pages')
      .select('is_archived')
      .eq('id', nextParentId)
      .eq('user_id', user.id)
      .maybeSingle()

    if (!parent || parent.is_archived) {
      nextParentId = null
    }
  }

  const ids = await collectDescendantIds(supabase, user.id, pageId)

  await supabase
    .from('pages')
    .update({ parent_id: nextParentId, is_archived: false })
    .eq('id', pageId)
    .eq('user_id', user.id)

  const childIds = ids.filter((id) => id !== pageId)
  if (childIds.length > 0) {
    await supabase
      .from('pages')
      .update({ is_archived: false })
      .in('id', childIds)
      .eq('user_id', user.id)
  }

  revalidatePath('/', 'layout')
  return { ok: true }
}

export async function permanentlyDeletePageAction(pageId: string) {
  const user = await requireUser()
  const supabase = await createSupabaseServerClient()

  const ids = await collectDescendantIds(supabase, user.id, pageId)

  await supabase.from('blocks').delete().in('ref_page_id', ids).eq('user_id', user.id)
  const { error } = await supabase.from('pages').delete().in('id', ids).eq('user_id', user.id)
  if (error) throw new Error(error.message)

  revalidatePath('/', 'layout')
  return { ok: true, deletedIds: ids }
}

export async function searchPagesAction(query: string) {
  const user = await requireUser()
  const q = query.trim()
  if (!q) return []

  const supabase = await createSupabaseServerClient()
  const escaped = q.replace(/[%_]/g, '\\$&')

  const [{ data: byTitle }, { data: byBlocks }] = await Promise.all([
    supabase
      .from('pages')
      .select('id, title, icon, updated_at')
      .eq('user_id', user.id)
      .eq('is_archived', false)
      .ilike('title', `%${escaped}%`)
      .order('updated_at', { ascending: false })
      .limit(20),
    supabase
      .from('blocks')
      .select('page_id')
      .eq('user_id', user.id)
      .ilike('text', `%${escaped}%`)
      .limit(30),
  ])

  const titleIds = new Set((byTitle ?? []).map((p) => p.id))
  const extraPageIds = [...new Set((byBlocks ?? []).map((b) => b.page_id))].filter((id) => !titleIds.has(id))

  let extraPages: { id: string; title: string; icon: string | null; updated_at: string }[] = []
  if (extraPageIds.length > 0) {
    const { data } = await supabase
      .from('pages')
      .select('id, title, icon, updated_at')
      .eq('user_id', user.id)
      .eq('is_archived', false)
      .in('id', extraPageIds)
    extraPages = data ?? []
  }

  const combined = [...(byTitle ?? []), ...extraPages]
    .sort((a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime())
    .slice(0, 20)

  return combined.map((m) => ({
    id: m.id,
    title: m.title,
    icon: m.icon,
    updatedAt: m.updated_at,
  }))
}
