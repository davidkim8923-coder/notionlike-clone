'use client'

import { useEffect, useRef } from 'react'

export function PageTitle({
  title,
  disabled,
  onChange,
  onPressEnter,
}: {
  title: string
  disabled?: boolean
  onChange: (nextTitle: string) => void
  onPressEnter?: () => void
}) {
  const ref = useRef<HTMLHeadingElement>(null)

  // 포커스 중이 아닐 때만 외부 title 변경을 DOM에 반영해 커서 점프를 방지합니다.
  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (document.activeElement !== el && el.textContent !== title) {
      el.textContent = title
    }
  }, [title])

  return (
    <h1
      ref={ref}
      contentEditable={!disabled}
      suppressContentEditableWarning
      spellCheck={false}
      data-placeholder="새 페이지"
      onInput={(e) => {
        onChange(e.currentTarget.textContent ?? '')
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter') {
          e.preventDefault()
          onPressEnter?.()
        }
      }}
      className="py-1 text-[40px] font-bold leading-[1.2] text-balance text-foreground outline-none"
    />
  )
}
