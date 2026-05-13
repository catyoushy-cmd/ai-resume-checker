'use client'

import Link from 'next/link'
import type { HistoryItem } from '@/types'

function scoreColor(score: number) {
  if (score >= 70) return 'var(--ok)'
  if (score >= 45) return 'var(--warn)'
  return 'var(--bad)'
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('ru-RU', {
    day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit',
  })
}

export default function RecentAnalyses({ items }: { items: HistoryItem[] }) {
  if (items.length === 0) return null

  return (
    <div className="space-y-3 pt-4">
      <div className="text-xs font-mono uppercase tracking-wider" style={{ color: 'hsl(var(--foreground) / 0.5)', letterSpacing: '0.12em' }}>
        Недавние анализы
      </div>
      <div className="flex flex-col gap-2">
        {items.map((item) => (
          <Link
            key={item.id}
            href={`/result/${item.id}`}
            className="flex items-center justify-between rounded-xl px-4 py-3 text-sm transition-all hover:translate-x-0.5"
            style={{ background: 'var(--surface)', border: '1px solid var(--ink-line)' }}
            onMouseEnter={(e) => (e.currentTarget.style.borderColor = 'var(--ink-line-strong)')}
            onMouseLeave={(e) => (e.currentTarget.style.borderColor = 'var(--ink-line)')}
          >
            <div className="min-w-0">
              <span className="font-medium truncate block">{item.name}</span>
              <span className="text-xs text-muted-foreground truncate block">{item.title}</span>
            </div>
            <div className="flex items-center gap-4 shrink-0 ml-4">
              <span className="font-semibold tabular-nums font-mono text-sm" style={{ color: scoreColor(item.score) }}>
                {item.score}%
              </span>
              <span className="text-xs font-mono text-muted-foreground hidden sm:block">
                {formatDate(item.createdAt)}
              </span>
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-muted-foreground">
                <polyline points="9 18 15 12 9 6" />
              </svg>
            </div>
          </Link>
        ))}
      </div>
    </div>
  )
}
