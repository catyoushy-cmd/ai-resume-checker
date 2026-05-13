'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { FileText, LayoutList, Mail, Download, Loader2, Package } from 'lucide-react'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import ResumeContent from './ResumeContent'
import HhExportView from './HhExportView'
import CoverLetterView from './CoverLetterView'
import CoverLetterSkeleton from './CoverLetterSkeleton'
import { buildResumeFilename } from '@/lib/utils/filename'
import type { CoverLetterSseEvent, RewrittenResume } from '@/types'

type Props = {
  resultId: string
  resume: RewrittenResume
  coverLetter: string | null
}

type DownloadKey = 'pdf' | 'hh' | 'cover' | 'bundle'

const DOWNLOAD_CONFIG: Record<Exclude<DownloadKey, 'bundle'>, { route: string; label: string }> = {
  pdf: { route: '/api/generate-pdf', label: 'Скачать PDF' },
  hh: { route: '/api/generate-hh-txt', label: 'Скачать TXT для hh.ru' },
  cover: { route: '/api/generate-cover-txt', label: 'Скачать письмо TXT' },
}

const TAB_TO_DOWNLOAD: Record<string, Exclude<DownloadKey, 'bundle'>> = {
  preview: 'pdf',
  hh: 'hh',
  cover: 'cover',
}

export default function ResultContent({ resultId, resume, coverLetter }: Props) {
  const [activeTab, setActiveTab] = useState<string>('preview')
  const [letter, setLetter] = useState<string | null>(coverLetter)
  const [streaming, setStreaming] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [downloading, setDownloading] = useState<DownloadKey | null>(null)
  const [downloadError, setDownloadError] = useState<string | null>(null)
  const startedRef = useRef(false)

  const startGeneration = useCallback(async () => {
    if (startedRef.current || letter) return
    startedRef.current = true
    setStreaming(true)
    setError(null)

    try {
      const res = await fetch('/api/cover-letter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resultId }),
      })

      if (!res.ok) {
        const body = await res.json().catch(() => ({}))
        throw new Error(body.error ?? `HTTP ${res.status}`)
      }

      const contentType = res.headers.get('content-type') ?? ''
      if (contentType.includes('application/json')) {
        const body = await res.json()
        if (typeof body.text === 'string') {
          setLetter(body.text)
          setStreaming(false)
          return
        }
        throw new Error('Неожиданный ответ сервера')
      }

      if (!res.body) throw new Error('Пустой ответ')

      const reader = res.body.getReader()
      const decoder = new TextDecoder()
      let buffer = ''

      while (true) {
        const { done, value } = await reader.read()
        if (done) break

        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split('\n')
        buffer = lines.pop() ?? ''

        for (const line of lines) {
          if (!line.startsWith('data: ')) continue
          const raw = line.slice(6).trim()

          let event: CoverLetterSseEvent
          try {
            event = JSON.parse(raw) as CoverLetterSseEvent
          } catch {
            continue
          }

          if (event.type === 'done') {
            setLetter(event.data.text)
            setStreaming(false)
          } else if (event.type === 'error') {
            throw new Error(event.data.message)
          }
        }
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Не удалось сгенерировать письмо'
      setError(message)
      setStreaming(false)
      startedRef.current = false
    }
  }, [resultId, letter])

  const handleTabChange = (value: string) => {
    setActiveTab(value)
    if (value === 'cover' && !letter && !streaming) {
      void startGeneration()
    }
  }

  useEffect(() => {
    return () => {
      // ничего не отменяем — стрим завершится сам
    }
  }, [])

  const triggerDownload = useCallback(async (key: DownloadKey) => {
    setDownloading(key)
    setDownloadError(null)
    try {
      const route = key === 'bundle' ? '/api/generate-bundle' : DOWNLOAD_CONFIG[key].route
      const res = await fetch(route, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resultId }),
      })
      if (!res.ok) {
        const body = await res.json().catch(() => ({}))
        throw new Error(body.error ?? `HTTP ${res.status}`)
      }
      const blob = await res.blob()
      const filename = parseFilename(res.headers.get('content-disposition')) ?? buildResumeFilename(resume, downloadTypeForKey(key))

      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = filename
      document.body.appendChild(a)
      a.click()
      a.remove()
      URL.revokeObjectURL(url)
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Скачивание не удалось'
      setDownloadError(message)
    } finally {
      setDownloading(null)
    }
  }, [resultId])

  const currentDownloadKey = TAB_TO_DOWNLOAD[activeTab]
  const currentLabel = DOWNLOAD_CONFIG[currentDownloadKey].label
  const isCurrentDownloading = downloading === currentDownloadKey
  const coverNotReady = activeTab === 'cover' && !letter

  return (
    <div className="space-y-5">
      <Tabs value={activeTab} onValueChange={handleTabChange}>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <TabsList className="w-full sm:w-auto grid grid-cols-3 sm:flex">
            <TabsTrigger value="preview" className="flex items-center justify-center gap-1.5 min-w-0">
              <FileText className="h-3.5 w-3.5 hidden sm:inline-block shrink-0" />
              <span className="truncate"><span className="hidden sm:inline">Превью </span>Резюме</span>
            </TabsTrigger>
            <TabsTrigger value="hh" className="flex items-center justify-center gap-1.5 min-w-0">
              <LayoutList className="h-3.5 w-3.5 hidden sm:inline-block shrink-0" />
              <span className="truncate">hh.ru</span>
            </TabsTrigger>
            <TabsTrigger value="cover" className="flex items-center justify-center gap-1.5 min-w-0">
              <Mail className="h-3.5 w-3.5 hidden sm:inline-block shrink-0" />
              <span className="truncate">Письмо</span>
            </TabsTrigger>
          </TabsList>

          <button
            type="button"
            onClick={() => triggerDownload(currentDownloadKey)}
            disabled={isCurrentDownloading || coverNotReady}
            className="inline-flex items-center justify-center gap-1.5 rounded-md px-3.5 py-2 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed"
            style={{ background: 'var(--accent-raw)' }}
          >
            {isCurrentDownloading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Download className="h-3.5 w-3.5" />
            )}
            {currentLabel}
          </button>
        </div>

        {downloadError && (
          <div
            className="rounded-md px-3 py-2 text-sm"
            style={{ background: 'var(--bad-soft)', color: 'var(--bad)' }}
          >
            {downloadError}
          </div>
        )}

        <TabsContent value="preview">
          <div className="rounded-xl border bg-white mt-3 min-h-[480px]">
            <ResumeContent resume={resume} />
          </div>
        </TabsContent>

        <TabsContent value="hh">
          <div className="mt-3 min-h-[480px]">
            <HhExportView resume={resume} />
          </div>
        </TabsContent>

        <TabsContent value="cover">
          <div className="mt-3 min-h-[480px]">
            {error ? (
              <div className="rounded-lg border border-destructive/40 bg-destructive/5 p-4 text-sm">
                <p className="text-destructive font-medium mb-2">Не удалось сгенерировать письмо</p>
                <p className="text-muted-foreground mb-3">{error}</p>
                <button
                  onClick={() => void startGeneration()}
                  className="rounded-md border bg-background px-3 py-1.5 text-xs font-medium hover:bg-accent"
                >
                  Попробовать снова
                </button>
              </div>
            ) : letter ? (
              <CoverLetterView text={letter} />
            ) : streaming ? (
              <CoverLetterSkeleton />
            ) : (
              <div className="py-6 text-center">
                <p className="text-sm text-muted-foreground mb-3">
                  Сопроводительное письмо ещё не сгенерировано
                </p>
                <button
                  onClick={() => void startGeneration()}
                  className="rounded-md bg-foreground text-background px-4 py-2 text-sm font-medium hover:opacity-90"
                >
                  Сгенерировать письмо
                </button>
              </div>
            )}
          </div>
        </TabsContent>
      </Tabs>

      {/* Bundle download CTA */}
      <div
        className="rounded-2xl px-5 sm:px-6 py-5 flex flex-col sm:flex-row items-center gap-4 justify-between"
        style={{ background: 'var(--surface-2)', border: '1px solid var(--ink-line)' }}
      >
        <div className="flex items-start gap-3 text-center sm:text-left">
          <div
            className="hidden sm:flex w-10 h-10 rounded-xl items-center justify-center shrink-0 mt-0.5"
            style={{ background: 'var(--accent-soft)', color: 'var(--accent-raw)' }}
          >
            <Package className="h-5 w-5" />
          </div>
          <div>
            <h3 className="font-semibold text-[15px] tracking-tight" style={{ letterSpacing: '-0.01em' }}>
              Скачать всё одним архивом
            </h3>
            <p className="text-[13px] mt-0.5" style={{ color: 'hsl(var(--foreground) / 0.6)' }}>
              PDF + версия для hh.ru + сопроводительное в одном .zip
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => triggerDownload('bundle')}
          disabled={downloading === 'bundle'}
          className="inline-flex items-center justify-center gap-1.5 rounded-md px-4 py-2 text-sm font-medium transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
          style={{ background: 'hsl(var(--foreground))', color: 'hsl(var(--background))' }}
        >
          {downloading === 'bundle' ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Собираем архив…
            </>
          ) : (
            <>
              <Download className="h-3.5 w-3.5" />
              Скачать .zip
            </>
          )}
        </button>
      </div>
    </div>
  )
}

function parseFilename(contentDisposition: string | null): string | null {
  if (!contentDisposition) return null
  // Try filename*= UTF-8 form first
  const utf8Match = contentDisposition.match(/filename\*=UTF-8''([^;]+)/i)
  if (utf8Match) return decodeURIComponent(utf8Match[1].trim())
  const match = contentDisposition.match(/filename="([^"]+)"/)
  if (match) return decodeURIComponent(match[1])
  return null
}

function downloadTypeForKey(key: DownloadKey): 'pdf' | 'hh' | 'cover' | 'bundle' {
  return key
}
