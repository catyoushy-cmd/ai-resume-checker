'use client'

import { useState, useCallback } from 'react'
import type { HistoryItem, MatchAnalysis, SseEvent } from '@/types'

type Status = 'idle' | 'analyzing' | 'rewriting' | 'saving' | 'done' | 'error'

type Options = {
  onDone: (id: string) => void
  onHistoryItem?: (item: HistoryItem) => void
}

export function useAnalysis({ onDone, onHistoryItem }: Options) {
  const [status, setStatus] = useState<Status>('idle')
  const [matchAnalysis, setMatchAnalysis] = useState<MatchAnalysis | null>(null)
  const [progress, setProgress] = useState(0)
  const [error, setError] = useState('')
  const [warning, setWarning] = useState('')

  const start = useCallback(async (resumeText: string, vacancyText: string) => {
    setStatus('analyzing')
    setMatchAnalysis(null)
    setProgress(0)
    setError('')
    setWarning('')

    try {
      const res = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resumeText, vacancyText }),
      })

      if (!res.ok || !res.body) {
        throw new Error(`HTTP ${res.status}`)
      }

      const reader = res.body.getReader()
      const decoder = new TextDecoder()
      let buffer = ''

      // Эвристика прогресса для rewriting: нарастает до 95%
      // пока идут чанки, затем скачком до 100% при done
      let chunkCount = 0
      let localMatch: MatchAnalysis | null = null

      while (true) {
        const { done, value } = await reader.read()
        if (done) break

        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split('\n')
        buffer = lines.pop() ?? ''

        for (const line of lines) {
          if (!line.startsWith('data: ')) continue
          const raw = line.slice(6).trim()

          let event: SseEvent
          try {
            event = JSON.parse(raw) as SseEvent
          } catch {
            continue
          }

          if (event.type === 'match') {
            localMatch = event.data
            setMatchAnalysis(event.data)
            setStatus('rewriting')
            setProgress(15)
          } else if (event.type === 'warning') {
            setWarning(event.data.message)
          } else if (event.type === 'chunk') {
            chunkCount++
            // Прогресс от 15 до 90 во время стриминга
            setProgress(Math.min(90, 15 + chunkCount * 0.5))
          } else if (event.type === 'done') {
            // Резюме готово — сохраняем в историю и редиректим.
            // Сопроводительное письмо генерируется лениво на странице результата.
            onHistoryItem?.({
              id: event.data.id,
              score: localMatch?.matchScore ?? 0,
              name: event.data.resumeJson.personalInfo.name,
              title: event.data.resumeJson.personalInfo.title,
              createdAt: new Date().toISOString(),
            })
            setStatus('done')
            setProgress(100)
            setTimeout(() => onDone(event.data.id), 300)
          } else if (event.type === 'error') {
            throw new Error(event.data.message)
          }
        }
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Неизвестная ошибка'
      setError(message)
      setStatus('error')
    }
  }, [onDone])

  return { start, status, matchAnalysis, progress, error, warning }
}
