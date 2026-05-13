'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

type Props = {
  containerClass?: string
}

export default function Header({ containerClass = 'max-w-6xl' }: Props) {
  const pathname = usePathname() ?? '/'
  const onLanding = pathname === '/'

  return (
    <header
      className="sticky top-0 z-40 backdrop-blur"
      style={{
        background: 'hsl(var(--background) / 0.85)',
        borderBottom: '1px solid var(--ink-line)',
      }}
    >
      <div className={`container mx-auto ${containerClass} px-5 sm:px-6 flex items-center justify-between`} style={{ height: 60 }}>
        <Link href="/" className="flex items-center gap-2.5 font-semibold tracking-tight">
          <div
            className="w-7 h-7 rounded-[7px] flex items-center justify-center text-[13px] font-bold"
            style={{ background: 'hsl(var(--foreground))', color: 'hsl(var(--background))' }}
          >
            A
          </div>
          <span className="text-[15px]">AI Resume Checker</span>
        </Link>
        {onLanding ? (
          <Link
            href="/app"
            className="rounded-[10px] px-4 py-2 font-medium text-sm transition-opacity hover:opacity-90"
            style={{ background: 'var(--accent-raw)', color: '#fff' }}
          >
            Попробовать
          </Link>
        ) : (
          <Link
            href="/"
            className="rounded-[10px] px-3 py-2 font-medium text-sm transition-colors"
            style={{ color: 'hsl(var(--foreground) / 0.7)' }}
          >
            На главную
          </Link>
        )}
      </div>
    </header>
  )
}
