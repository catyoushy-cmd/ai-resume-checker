'use client'

import { useCallback, useRef, useState } from 'react'
import { FileText, Upload, AlertCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'
import { cn } from '@/lib/utils'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

type ParsedFile = {
  filename: string
  pageCount: number | null
  text: string
}

type UploadState =
  | { status: 'idle' }
  | { status: 'dragging' }
  | { status: 'loading' }
  | { status: 'done'; file: ParsedFile }
  | { status: 'error'; message: string }

type Meta = { source: 'file'; filename: string; pageCount: number | null } | { source: 'manual' }

type Props = {
  onChange: (text: string, meta?: Meta) => void
  disabled?: boolean
}

const ACCEPTED_MIME =
  'application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/msword'
const ACCEPTED_EXT = '.pdf,.docx,.doc'

const ACCEPTED_MIME_SET = new Set([
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/msword',
])

function isAcceptedFile(file: File): boolean {
  if (ACCEPTED_MIME_SET.has(file.type)) return true
  const ext = file.name.split('.').pop()?.toLowerCase()
  return ext === 'pdf' || ext === 'docx' || ext === 'doc'
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export default function ResumeUploader({ onChange, disabled }: Props) {
  const [uploadState, setUploadState] = useState<UploadState>({ status: 'idle' })
  const [manualText, setManualText] = useState('')
  const [activeTab, setActiveTab] = useState<'file' | 'manual'>('file')
  const inputRef = useRef<HTMLInputElement>(null)

  // ── Upload logic ──────────────────────────────────────────────────────────

  const processFile = useCallback(
    async (file: File) => {
      if (file.size > 5 * 1024 * 1024) {
        setUploadState({ status: 'error', message: 'Файл слишком большой. Максимальный размер — 5 МБ' })
        return
      }

      if (!isAcceptedFile(file)) {
        setUploadState({ status: 'error', message: 'Поддерживаются только PDF, DOCX и DOC' })
        return
      }

      setUploadState({ status: 'loading' })

      try {
        const formData = new FormData()
        formData.append('file', file)

        const res = await fetch('/api/parse-pdf', { method: 'POST', body: formData })
        const data = await res.json()

        if (!res.ok) {
          throw new Error(data.error ?? `Ошибка сервера: ${res.status}`)
        }

        const parsed: ParsedFile = {
          filename: data.filename,
          pageCount: data.pageCount ?? null,
          text: data.text,
        }

        setUploadState({ status: 'done', file: parsed })
        onChange(parsed.text, { source: 'file', filename: parsed.filename, pageCount: parsed.pageCount })
      } catch (err) {
        setUploadState({
          status: 'error',
          message: err instanceof Error ? err.message : 'Неизвестная ошибка',
        })
      }
    },
    [onChange],
  )

  // ── Drag & Drop handlers ──────────────────────────────────────────────────

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setUploadState((prev) => (prev.status === 'loading' ? prev : { status: 'dragging' }))
  }, [])

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    if (e.currentTarget.contains(e.relatedTarget as Node)) return
    setUploadState((prev) => (prev.status === 'dragging' ? { status: 'idle' } : prev))
  }, [])

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault()
      const file = e.dataTransfer.files[0]
      if (file) processFile(file)
    },
    [processFile],
  )

  const handleInputChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0]
      if (file) processFile(file)
      e.target.value = ''
    },
    [processFile],
  )

  const handleReset = useCallback(() => {
    setUploadState({ status: 'idle' })
    onChange('')
  }, [onChange])

  // ── Manual text handler ───────────────────────────────────────────────────

  const handleManualChange = useCallback(
    (e: React.ChangeEvent<HTMLTextAreaElement>) => {
      setManualText(e.target.value)
      onChange(e.target.value, { source: 'manual' })
    },
    [onChange],
  )

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <div
      className="rounded-2xl p-5 space-y-3"
      style={{ background: 'var(--surface)', border: '1px solid var(--ink-line)' }}
    >
      {/* Card header */}
      <div className="flex items-center justify-between">
        <h3 className="text-base font-medium">Резюме</h3>
        {uploadState.status === 'done' && (
          <span
            className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-mono"
            style={{ background: 'var(--ok-soft)', color: 'var(--ok)' }}
          >
            <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="20 6 9 17 4 12" />
            </svg>
            файл прочитан
          </span>
        )}
      </div>

      <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as 'file' | 'manual')}>
        <TabsList className="w-full">
          <TabsTrigger value="file" className="flex-1" disabled={disabled}>
            Файл
          </TabsTrigger>
          <TabsTrigger value="manual" className="flex-1" disabled={disabled}>
            Текст
          </TabsTrigger>
        </TabsList>

        {/* ── File Tab ── */}
        <TabsContent value="file">
          {uploadState.status === 'done' ? (
            <ParsedPreview file={uploadState.file} onReset={handleReset} disabled={disabled} />
          ) : (
            <div
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              onClick={() => !disabled && inputRef.current?.click()}
              className={cn(
                'relative flex min-h-[260px] cursor-pointer flex-col items-center justify-center gap-3 rounded-xl text-center transition-colors',
                uploadState.status === 'dragging'
                  ? 'bg-[var(--accent-soft)]'
                  : 'hover:bg-[var(--bg-2)]',
                uploadState.status === 'error' && 'bg-[var(--bad-soft)]',
                (disabled || uploadState.status === 'loading') && 'cursor-not-allowed opacity-60',
              )}
              style={{
                border: `1.5px dashed ${uploadState.status === 'dragging' ? 'var(--accent-raw)' : uploadState.status === 'error' ? 'var(--bad)' : 'var(--ink-line-strong)'}`,
                background: uploadState.status === 'dragging' ? 'var(--accent-soft)' : uploadState.status === 'error' ? 'var(--bad-soft)' : 'var(--surface-2)',
              }}
            >
              <input
                ref={inputRef}
                type="file"
                accept={`${ACCEPTED_EXT},${ACCEPTED_MIME}`}
                className="hidden"
                disabled={disabled || uploadState.status === 'loading'}
                onChange={handleInputChange}
              />
              {uploadState.status === 'loading' ? (
                <LoadingState />
              ) : uploadState.status === 'error' ? (
                <ErrorState message={uploadState.message} onRetry={handleReset} />
              ) : (
                <IdleState isDragging={uploadState.status === 'dragging'} />
              )}
            </div>
          )}
        </TabsContent>

        {/* ── Manual Tab ── */}
        <TabsContent value="manual">
          <div className="space-y-2">
            <Textarea
              placeholder="Вставьте текст резюме сюда…"
              value={manualText}
              onChange={handleManualChange}
              disabled={disabled}
              className="min-h-[260px] resize-y font-mono text-xs leading-relaxed"
              style={{ background: 'hsl(var(--background))', border: '1px solid var(--ink-line)' }}
            />
            <div className="flex items-center justify-between text-xs font-mono text-muted-foreground">
              <span>Минимум 100 символов</span>
              <span className={cn(manualText.length >= 100 && 'font-medium')} style={{ color: manualText.length >= 100 ? 'var(--ok)' : undefined }}>
                {manualText.length} симв.
              </span>
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Sub-components
// ---------------------------------------------------------------------------

function IdleState({ isDragging }: { isDragging: boolean }) {
  return (
    <>
      <div
        className="p-3 rounded-xl"
        style={{ background: isDragging ? 'var(--accent-soft)' : 'var(--bg-2)', color: isDragging ? 'var(--accent-raw)' : 'hsl(var(--muted-foreground))' }}
      >
        <Upload className="h-6 w-6" />
      </div>
      <div className="space-y-1">
        <p className="text-sm font-medium">
          {isDragging ? 'Отпустите файл' : 'Перетащите файл резюме'}
        </p>
        <p className="text-xs font-mono text-muted-foreground">PDF, DOCX или DOC · максимум 5 МБ</p>
      </div>
    </>
  )
}

function LoadingState() {
  return (
    <>
      <div className="p-3 rounded-xl" style={{ background: 'var(--accent-soft)', color: 'var(--accent-raw)' }}>
        <FileText className="h-6 w-6 animate-pulse" />
      </div>
      <div className="space-y-1">
        <p className="text-sm font-medium">Читаем документ…</p>
        <p className="text-xs font-mono text-muted-foreground">Извлекаем текст из файла</p>
      </div>
    </>
  )
}

function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <>
      <div className="p-3 rounded-xl" style={{ background: 'var(--bad-soft)', color: 'var(--bad)' }}>
        <AlertCircle className="h-6 w-6" />
      </div>
      <div className="space-y-1">
        <p className="text-sm font-medium" style={{ color: 'var(--bad)' }}>Ошибка</p>
        <p className="text-xs text-muted-foreground max-w-[260px]">{message}</p>
      </div>
      <Button
        variant="outline"
        size="sm"
        onClick={(e) => { e.stopPropagation(); onRetry() }}
      >
        Попробовать снова
      </Button>
    </>
  )
}

function ParsedPreview({
  file,
  onReset,
  disabled,
}: {
  file: ParsedFile
  onReset: () => void
  disabled?: boolean
}) {
  const preview = file.text.slice(0, 200).trim()
  const hasMore = file.text.length > 200
  const ext = file.filename.split('.').pop()?.toUpperCase() ?? 'FILE'

  return (
    <div className="space-y-3">
      {/* File row */}
      <div
        className="flex items-center gap-3 p-3.5 rounded-xl"
        style={{ background: 'var(--surface)', border: '1px solid var(--ink-line)' }}
      >
        <div
          className="w-10 h-12 rounded-[6px] flex items-center justify-center text-xs font-mono text-muted-foreground shrink-0"
          style={{ background: 'var(--bg-2)', border: '1px solid var(--ink-line)' }}
        >
          {ext}
        </div>
        <div className="flex-1 min-w-0">
          <div className="text-sm font-medium truncate">{file.filename}</div>
          <div className="text-xs font-mono text-muted-foreground mt-0.5">
            {file.pageCount !== null ? `${file.pageCount} ${pluralPages(file.pageCount)} · ` : ''}
            {Math.round(file.text.length / 1000)} тыс. симв.
          </div>
        </div>
        {!disabled && (
          <button
            onClick={onReset}
            className="text-muted-foreground hover:text-foreground transition-colors p-1"
            title="Заменить файл"
          >
            <span className="text-xs font-mono">Заменить</span>
          </button>
        )}
      </div>

      {/* Preview */}
      <div className="rounded-xl p-3.5" style={{ background: 'var(--bg-2)', border: '1px solid var(--ink-line)' }}>
        <div className="text-xs font-mono text-muted-foreground uppercase tracking-wider mb-2">Превью</div>
        <p className="text-xs leading-relaxed font-mono text-foreground/80 whitespace-pre-wrap break-words">
          {preview}
          {hasMore && (
            <span className="text-muted-foreground"> …ещё {file.text.length - 200} симв.</span>
          )}
        </p>
      </div>
    </div>
  )
}

function pluralPages(n: number): string {
  if (n % 10 === 1 && n % 100 !== 11) return 'страница'
  if ([2, 3, 4].includes(n % 10) && ![12, 13, 14].includes(n % 100)) return 'страниц'
  return 'страниц'
}
