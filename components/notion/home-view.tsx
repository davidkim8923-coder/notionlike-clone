'use client'

import { useEffect, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { Clock, FileText, Plus } from 'lucide-react'
import { formatRelativeTime, pageTitle } from '@/lib/pages'
import { useWorkspace } from './app-shell'

function getGreetingByHour(hour: number) {
  if (hour < 12) return '좋은 아침이에요'
  if (hour < 18) return '좋은 오후예요'
  return '좋은 저녁이에요'
}

function getKstGreeting() {
  const kstHour =
    Number(
      new Intl.DateTimeFormat('en-US', {
        hour: 'numeric',
        hour12: false,
        timeZone: 'Asia/Seoul',
      }).format(new Date()),
    ) % 24
  return getGreetingByHour(kstHour)
}

export function HomeView() {
  const { user, pages, createNewPage, isCreatingPage } = useWorkspace()
  const [greeting, setGreeting] = useState(getKstGreeting)

  useEffect(() => {
    setGreeting(getGreetingByHour(new Date().getHours()))
  }, [])

  const recent = [...pages]
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
    .slice(0, 10)

  return (
    <div className="mx-auto w-full max-w-[900px] px-6 pt-16 pb-24 md:px-24">
      <h1
        suppressHydrationWarning
        className="text-center text-3xl font-bold text-balance text-foreground"
      >
        {greeting}, {user.name}님
      </h1>

      <section aria-labelledby="recent-heading" className="mt-12">
        <h2 id="recent-heading" className="flex items-center gap-1.5 px-1 text-xs font-medium text-muted-foreground">
          <Clock className="size-3.5" />
          최근 수정한 페이지
        </h2>
        <ul className="-mx-1 mt-3 flex flex-wrap gap-4 px-1 pb-3">
          {recent.map((page) => (
            <li key={page.id} className="shrink-0">
              <Link
                href={`/${page.id}`}
                className="flex h-36 w-36 flex-col overflow-hidden rounded-2xl bg-card shadow-[0_0_0_1px_rgba(55,53,47,0.09),0_2px_4px_rgba(15,15,15,0.04)] transition-shadow hover:shadow-[0_0_0_1px_rgba(55,53,47,0.12),0_4px_12px_rgba(15,15,15,0.1)]"
              >
                <div className="relative h-11 shrink-0 bg-muted">
                  {page.cover && <Image src={page.cover} alt="" fill sizes="144px" className="object-cover" />}
                </div>
                <div className="relative flex flex-1 flex-col px-4 pb-3">
                  <span className="-mt-3.5 flex h-7 items-end text-[26px] leading-none">
                    {page.icon ?? <FileText className="size-6 text-muted-foreground" />}
                  </span>
                  <span className="mt-2.5 line-clamp-2 text-sm font-semibold leading-snug text-foreground">
                    {pageTitle(page)}
                  </span>
                  <span className="mt-auto flex items-center gap-1.5 text-xs text-faint">
                    <span className="flex size-4 items-center justify-center rounded-full bg-secondary text-[9px] font-medium text-muted-foreground">
                      {page.editedBy.slice(0, 1)}
                    </span>
                    <span suppressHydrationWarning className="truncate">
                      {formatRelativeTime(page.updatedAt)}
                    </span>
                  </span>
                </div>
              </Link>
            </li>
          ))}
          <li className="shrink-0">
            <button
              type="button"
              disabled={isCreatingPage}
              onClick={() => createNewPage()}
              className="flex h-36 w-36 flex-col justify-end gap-2 rounded-2xl bg-card px-4 pb-4 text-left text-muted-foreground shadow-[0_0_0_1px_rgba(55,53,47,0.09)] hover:bg-accent disabled:opacity-50"
            >
              <Plus className="size-6" />
              <span className="text-sm font-semibold">새 페이지</span>
            </button>
          </li>
        </ul>
      </section>
    </div>
  )
}
