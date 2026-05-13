'use client'

import { useCallback, useEffect, useState } from 'react'
import type { HistoryItem } from '@/types'

const STORAGE_KEY = 'resume_history'
const MAX_ITEMS = 5

function readLocal(): HistoryItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? (JSON.parse(raw) as HistoryItem[]) : []
  } catch {
    return []
  }
}

function mergeAndCap(a: HistoryItem[], b: HistoryItem[]): HistoryItem[] {
  const seen = new Set<string>()
  return [...a, ...b]
    .filter((item) => {
      if (seen.has(item.id)) return false
      seen.add(item.id)
      return true
    })
    .sort((x, y) => new Date(y.createdAt).getTime() - new Date(x.createdAt).getTime())
    .slice(0, MAX_ITEMS)
}

export function useHistory() {
  const [history, setHistory] = useState<HistoryItem[]>([])

  useEffect(() => {
    const local = readLocal()
    // Optimistically show localStorage first, then merge with server data
    if (local.length > 0) setHistory(local)

    fetch('/api/results/history')
      .then((r) => r.json())
      .then(({ items }: { items: HistoryItem[] }) => {
        if (!items?.length && local.length === 0) return
        const merged = mergeAndCap(items ?? [], local)
        setHistory(merged)
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(merged))
        } catch {}
      })
      .catch(() => {})
  }, [])

  const addItem = useCallback((item: HistoryItem) => {
    setHistory((prev) => {
      const merged = mergeAndCap([item], prev)
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(merged))
      } catch {}
      return merged
    })
  }, [])

  return { history, addItem }
}
