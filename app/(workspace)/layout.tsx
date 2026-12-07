import { AppShell } from '@/components/notion/app-shell'
import { requireUser } from '@/lib/auth'
import { getWorkspaceData } from '@/lib/notion-queries'

export default async function WorkspaceLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const user = await requireUser()
  const { pages, archivedPages } = await getWorkspaceData(user.id, user.name)

  return (
    <AppShell user={user} pages={pages} archivedPages={archivedPages}>
      {children}
    </AppShell>
  )
}
