'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import ResumeUploader from './ResumeUploader'
import JobDescriptionInput from '@/components/resume/JobDescriptionInput'
import AnalysisProgress from '@/components/resume/AnalysisProgress'
import RecentAnalyses from '@/components/resume/RecentAnalyses'
import { useAnalysis } from '@/hooks/useAnalysis'
import { useHistory } from '@/hooks/useHistory'

type ResumeMeta =
  | { source: 'file'; filename: string; pageCount: number | null }
  | { source: 'manual' }
  | null

export default function AppPage() {
  const router = useRouter()
  const [resumeText, setResumeText] = useState('')
  const [resumeMeta, setResumeMeta] = useState<ResumeMeta>(null)
  const [vacancyText, setVacancyText] = useState('')
  const { history, addItem } = useHistory()
  const { start, status, matchAnalysis, progress, error, warning } = useAnalysis({
    onDone: (id) => router.push(`/result/${id}`),
    onHistoryItem: addItem,
  })

  const isRunning = status !== 'idle' && status !== 'error'
  const canSubmit = resumeText.length > 100 && vacancyText.length > 20 && status === 'idle'

  // Two-phase exit: when isRunning flips to true, mark form as exiting,
  // wait for fade-out animation to finish, then unmount it.
  const [showForm, setShowForm] = useState(true)
  const [formExiting, setFormExiting] = useState(false)
  const exitTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(() => {
    if (isRunning && showForm) {
      setFormExiting(true)
      exitTimer.current = setTimeout(() => setShowForm(false), 220)
    } else if (!isRunning && !showForm) {
      setShowForm(true)
      setFormExiting(false)
    }
    return () => {
      if (exitTimer.current) clearTimeout(exitTimer.current)
    }
  }, [isRunning, showForm])

  // beforeunload guard during analysis — browser shows native confirm dialog
  useEffect(() => {
    if (!isRunning) return
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault()
      e.returnValue = ''
    }
    window.addEventListener('beforeunload', handler)
    return () => window.removeEventListener('beforeunload', handler)
  }, [isRunning])

  return (
    <div className="space-y-6">
      {showForm && (
        <div className={formExiting ? 'fade-out space-y-6' : 'space-y-6'}>
          {/* Page header */}
          <div className="pb-2" style={{ borderBottom: '1px solid var(--ink-line)' }}>
            <h1 className="text-[28px] font-semibold tracking-tight" style={{ letterSpacing: '-0.02em' }}>
              Резюме и вакансия
            </h1>
            <p className="text-sm text-muted-foreground mt-1">
              Загрузите резюме и вставьте описание вакансии — анализ запустится одной кнопкой
            </p>
          </div>

          {/* Upload grid */}
          <div className="grid gap-5 md:grid-cols-2">
            <ResumeUploader
              onChange={(text, meta) => {
                setResumeText(text)
                setResumeMeta(meta ?? null)
              }}
              disabled={false}
            />
            <JobDescriptionInput value={vacancyText} onChange={setVacancyText} disabled={false} />
          </div>
        </div>
      )}

      {/* Compact running summary */}
      {isRunning && !showForm && (
        <div className="fade-up">
          <RunningSummary resumeMeta={resumeMeta} resumeChars={resumeText.length} vacancyChars={vacancyText.length} />
        </div>
      )}

      {/* Warning */}
      {warning && (
        <div
          className="rounded-xl px-4 py-3 text-sm whitespace-pre-line"
          style={{ background: 'var(--warn-soft)', color: 'var(--warn)', border: '1px solid rgba(180,83,9,0.18)' }}
        >
          {warning}
        </div>
      )}

      {/* Error */}
      {error && (
        <div
          className="rounded-xl px-4 py-3 text-sm whitespace-pre-line"
          style={{ background: 'var(--bad-soft)', color: 'var(--bad)', border: '1px solid rgba(185,28,28,0.18)' }}
        >
          {error}
        </div>
      )}

      {/* Progress */}
      {isRunning && !showForm && (
        <div className="fade-up">
          <AnalysisProgress status={status} matchAnalysis={matchAnalysis} progress={progress} />
        </div>
      )}

      {/* CTA bar */}
      {showForm && (
        <div
          className={formExiting ? 'fade-out' : ''}
        ><div
          className="flex flex-col sm:flex-row items-center gap-4 justify-between rounded-2xl px-5 sm:px-6 py-5 sticky bottom-4"
          style={{ background: 'var(--surface)', border: '1px solid var(--ink-line-strong)', boxShadow: 'var(--shadow-md)' }}
        >
          <div className="flex items-center gap-3 flex-wrap text-xs" style={{ color: 'hsl(var(--foreground) / 0.6)' }}>
            <span className="inline-flex items-center gap-1.5">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="11" width="18" height="11" rx="2" ry="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" />
              </svg>
              Файлы не сохраняются
            </span>
            <span>·</span>
            <span>~60 секунд</span>
          </div>

          <button
            onClick={() => start(resumeText, vacancyText)}
            disabled={!canSubmit}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-[10px] px-6 py-3 text-[15px] font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed"
            style={{ background: 'var(--accent-raw)', boxShadow: canSubmit ? 'var(--shadow-md)' : 'none' }}
          >
            Проверить совпадение
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="5" y1="12" x2="19" y2="12" /><polyline points="12 5 19 12 12 19" />
            </svg>
          </button>
        </div>
        </div>
      )}

      {!isRunning && <RecentAnalyses items={history} />}
    </div>
  )
}

function RunningSummary({
  resumeMeta,
  resumeChars,
  vacancyChars,
}: {
  resumeMeta: ResumeMeta
  resumeChars: number
  vacancyChars: number
}) {
  const resumeLabel =
    resumeMeta?.source === 'file'
      ? resumeMeta.filename
      : resumeMeta?.source === 'manual'
        ? `Текст резюме · ${resumeChars.toLocaleString('ru')} симв.`
        : `${resumeChars.toLocaleString('ru')} симв.`

  return (
    <div
      className="rounded-2xl px-5 py-4 flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-6"
      style={{ background: 'var(--surface)', border: '1px solid var(--ink-line)' }}
    >
      <div className="flex items-center gap-3 flex-1 min-w-0">
        <div className="w-9 h-11 rounded-[5px] flex items-center justify-center text-[10px] font-medium shrink-0" style={{ background: 'var(--bg-2)', color: 'hsl(var(--foreground) / 0.55)' }}>
          {resumeMeta?.source === 'file' ? (resumeMeta.filename.split('.').pop()?.toUpperCase() ?? 'FILE') : 'TXT'}
        </div>
        <div className="min-w-0">
          <div className="text-xs uppercase tracking-[0.12em] mb-0.5" style={{ color: 'hsl(var(--foreground) / 0.5)' }}>Резюме</div>
          <div className="text-sm font-medium truncate">{resumeLabel}</div>
        </div>
      </div>
      <div className="hidden sm:block w-px h-8" style={{ background: 'var(--ink-line)' }} />
      <div className="flex-1 min-w-0">
        <div className="text-xs uppercase tracking-[0.12em] mb-0.5" style={{ color: 'hsl(var(--foreground) / 0.5)' }}>Вакансия</div>
        <div className="text-sm font-medium">{vacancyChars.toLocaleString('ru')} симв.</div>
      </div>
    </div>
  )
}
