import { HomeView } from '@/components/notion/home-view'
import { Topbar } from '@/components/notion/topbar'

export default function HomePage() {
  return (
    <>
      <Topbar />
      <main className="flex-1 overflow-y-auto">
        <HomeView />
      </main>
    </>
  )
}
