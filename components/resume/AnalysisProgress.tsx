'use client'

import type { MatchAnalysis } from '@/types'

type Status = 'idle' | 'analyzing' | 'rewriting' | 'saving' | 'done' | 'error'

type Props = {
  status: Status
  matchAnalysis: MatchAnalysis | null
  progress: number
}

const STAGES: { key: Status; label: string; hint: string }[] = [
  { key: 'analyzing', label: 'Сравниваем резюме с вакансией', hint: 'Считаем score, ищем сильные стороны и пробелы' },
  { key: 'rewriting', label: 'Переписываем под вакансию', hint: 'Без выдумок — только то, что есть в оригинале' },
  { key: 'done', label: 'Сохраняем результат', hint: 'Сейчас откроется страница с разбором' },
]

const ORDER: Status[] = ['analyzing', 'rewriting', 'saving', 'done']

function stageState(stageKey: Status, currentStatus: Status): 'done' | 'now' | 'todo' {
  const stageIdx = ORDER.indexOf(stageKey)
  const currentIdx = ORDER.indexOf(currentStatus)
  if (stageIdx < currentIdx) return 'done'
  // 'saving' shares stage with 'done' visually
  if (stageKey === 'done' && currentStatus === 'saving') return 'now'
  if (stageIdx === currentIdx) return 'now'
  return 'todo'
}

export default function AnalysisProgress({ status, matchAnalysis, progress }: Props) {
  return (
    <div
      className="rounded-2xl p-6 sm:p-7 space-y-5"
      style={{ background: 'var(--surface)', border: '1px solid var(--ink-line)', boxShadow: 'var(--shadow-sm)' }}
    >
      {/* Heading */}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-2.5">
          <span
            className="w-2 h-2 rounded-full"
            style={{ background: 'var(--accent-raw)', boxShadow: '0 0 0 4px var(--accent-soft)', animation: 'ring-pulse 1.6s ease-in-out infinite' }}
          />
          <h2 className="text-[18px] sm:text-[19px] font-semibold tracking-tight" style={{ letterSpacing: '-0.02em' }}>
            Идёт анализ
          </h2>
        </div>
        <span className="text-xs" style={{ color: 'hsl(var(--foreground) / 0.55)' }}>
          можно закрыть вкладку — результат сохранится
        </span>
      </div>

      {/* Stages */}
      <div className="space-y-2.5">
        {STAGES.map((stage, idx) => {
          const state = stageState(stage.key, status)
          return (
            <div
              key={stage.key}
              className="flex items-start gap-3 rounded-xl px-4 py-3 transition-colors"
              style={{
                background: state === 'now' ? 'var(--accent-soft)' : 'transparent',
                border: state === 'now' ? '1px solid var(--accent-line)' : '1px solid transparent',
              }}
            >
              <div
                className="shrink-0 w-7 h-7 rounded-full flex items-center justify-center text-xs font-medium mt-0.5"
                style={{
                  background: state === 'done' ? 'var(--ok)' : state === 'now' ? 'var(--accent-raw)' : 'var(--bg-2)',
                  color: state === 'done' || state === 'now' ? '#fff' : 'hsl(var(--foreground) / 0.5)',
                }}
              >
                {state === 'done' ? (
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                ) : state === 'now' ? (
                  <Spinner />
                ) : (
                  <span>{idx + 1}</span>
                )}
              </div>
              <div className="flex-1 min-w-0">
                <div
                  className="text-[15px] font-medium leading-tight"
                  style={{
                    color: state === 'todo' ? 'hsl(var(--foreground) / 0.45)' : 'hsl(var(--foreground))',
                  }}
                >
                  {stage.label}
                </div>
                <div
                  className="text-[13px] mt-0.5 leading-snug"
                  style={{ color: state === 'todo' ? 'hsl(var(--foreground) / 0.35)' : 'hsl(var(--foreground) / 0.6)' }}
                >
                  {stage.hint}
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {/* Match preview — appears once we have score */}
      {matchAnalysis && (
        <div className="pt-4" style={{ borderTop: '1px solid var(--ink-line)' }}>
          <div className="text-xs uppercase tracking-[0.12em] mb-3" style={{ color: 'hsl(var(--foreground) / 0.5)' }}>
            Предварительный матч
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl p-3" style={{ background: 'var(--ok-soft)', border: '1px solid rgba(4,120,87,0.15)' }}>
              <div className="text-[11px] uppercase tracking-wider font-medium mb-1" style={{ color: 'var(--ok)' }}>Совпадение</div>
              <div className="text-2xl font-semibold tabular-nums" style={{ color: 'var(--ok)', letterSpacing: '-0.02em' }}>
                {matchAnalysis.matchScore}<span className="text-base">%</span>
              </div>
            </div>
            <div className="rounded-xl p-3" style={{ background: 'var(--accent-soft)', border: '1px solid var(--accent-line)' }}>
              <div className="text-[11px] uppercase tracking-wider font-medium mb-1" style={{ color: 'var(--accent-raw)' }}>Сильные</div>
              <div className="text-[12px] leading-snug" style={{ color: 'var(--accent-raw)' }}>
                {matchAnalysis.strongPoints.slice(0, 2).map((p, i) => (
                  <div key={i} className="truncate">· {p}</div>
                ))}
              </div>
            </div>
            <div className="rounded-xl p-3" style={{ background: 'var(--warn-soft)', border: '1px solid rgba(180,83,9,0.18)' }}>
              <div className="text-[11px] uppercase tracking-wider font-medium mb-1" style={{ color: 'var(--warn)' }}>Добавим слова</div>
              <div className="text-[12px] leading-snug" style={{ color: 'var(--warn)' }}>
                {matchAnalysis.keywords.slice(0, 3).join(', ')}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function Spinner() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" className="animate-spin">
      <path d="M21 12a9 9 0 1 1-6.219-8.56" />
    </svg>
  )
}
