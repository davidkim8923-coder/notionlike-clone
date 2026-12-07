import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { PageView } from '@/components/notion/page-view'
import { Topbar } from '@/components/notion/topbar'
import { requireUser } from '@/lib/auth'
import { getPageDetailForUser } from '@/lib/notion-queries'
import { pageTitle } from '@/lib/pages'

type Props = { params: Promise<{ pageId: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const user = await requireUser()
  const { pageId } = await params
  const page = await getPageDetailForUser(user.id, user.name, pageId)
  return { title: page ? `${pageTitle(page)} | 내 워크스페이스` : '내 워크스페이스' }
}

export default async function NotionPage({ params }: Props) {
  const user = await requireUser()
  const { pageId } = await params
  const page = await getPageDetailForUser(user.id, user.name, pageId)
  if (!page) notFound()

  return (
    <>
      <Topbar page={page} />
      <main className="flex-1 overflow-y-auto">
        <PageView key={`${page.id}-${page.isArchived}`} page={page} />
      </main>
    </>
  )
}
