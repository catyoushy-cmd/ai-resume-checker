import { notFound } from 'next/navigation'
import Link from 'next/link'
import { getResultSecure } from '@/lib/results/getResultSecure'
import CollapsibleList from '@/components/resume/CollapsibleList'
import ResultPaywall from './ResultPaywall'
import ResultContent from '@/components/resume/ResultContent'
import ResultTeaserTabs from '@/components/resume/ResultTeaserTabs'

function scoreLabel(score: number): string {
  if (score >= 70) return 'Сильное совпадение'
  if (score >= 45) return 'Среднее совпадение'
  return 'Слабое совпадение'
}

function scoreColor(score: number): string {
  if (score >= 70) return 'var(--ok)'
  if (score >= 45) return 'var(--warn)'
  return 'var(--bad)'
}

function summaryLine(score: number): string {
  if (score >= 70) return 'Хорошая база — резюме адаптировано под вакансию'
  if (score >= 45) return 'Есть совпадения, но несколько моментов стоит усилить'
  return 'Частичное совпадение — AI работал с имеющимся опытом'
}

type Props = { params: { id: string } }

export default async function ResultPage({ params }: Props) {
  const result = await getResultSecure(params.id)
  if (!result) notFound()
  const isPaid = result.status === 'paid'

  const teaser = {
    name: result.rewritten_resume.personalInfo.name,
    title: result.rewritten_resume.personalInfo.title,
  }

  const R = 56
  const C = 2 * Math.PI * R
  const offset = C - (result.match_score / 100) * C
  const color = scoreColor(result.match_score)

  return (
    <div className="container mx-auto max-w-5xl px-5 sm:px-6 py-6 sm:py-8 space-y-5">
      {/* Restart link */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <Link
          href="/app"
          className="inline-flex items-center gap-1.5 text-sm transition-colors"
          style={{ color: 'hsl(var(--foreground) / 0.6)' }}
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="19" y1="12" x2="5" y2="12" /><polyline points="12 19 5 12 12 5" />
          </svg>
          Анализировать другое резюме
        </Link>
        {isPaid && (
          <span
            className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium"
            style={{ background: 'var(--ok-soft)', color: 'var(--ok)' }}
          >
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="20 6 9 17 4 12" />
            </svg>
            Оплачено
          </span>
        )}
      </div>

      {/* Compact audit hero */}
      <div
        className="rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row gap-5 sm:gap-7 items-center sm:items-start"
        style={{ background: 'var(--surface)', border: '1px solid var(--ink-line)' }}
      >
        {/* Score ring */}
        <div className="relative w-[136px] h-[136px] shrink-0">
          <svg width="136" height="136" style={{ transform: 'rotate(-90deg)' }}>
            <circle cx="68" cy="68" r={R} fill="none" stroke="var(--bg-2)" strokeWidth="10" />
            <circle
              cx="68" cy="68" r={R} fill="none"
              stroke={color} strokeWidth="10" strokeLinecap="round"
              strokeDasharray={C} strokeDashoffset={offset}
              className="score-ring-anim"
              style={{ ['--ring-c' as string]: C } as React.CSSProperties}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <div className="text-[34px] font-semibold leading-none tabular-nums" style={{ letterSpacing: '-0.04em', color }}>
              {result.match_score}
              <span className="text-[16px] font-normal ml-0.5" style={{ color: 'hsl(var(--foreground) / 0.5)' }}>%</span>
            </div>
            <div className="text-[9px] uppercase tracking-[0.14em] mt-1.5" style={{ color: 'hsl(var(--foreground) / 0.5)' }}>
              совпадение
            </div>
          </div>
        </div>

        {/* Summary right */}
        <div className="flex-1 min-w-0 text-center sm:text-left">
          <div className="text-xs uppercase tracking-[0.14em] mb-1.5" style={{ color }}>
            {scoreLabel(result.match_score)}
          </div>
          <h1 className="text-[20px] sm:text-[22px] font-semibold tracking-tight mb-3 leading-snug" style={{ letterSpacing: '-0.02em' }}>
            {summaryLine(result.match_score)}
          </h1>

          {/* Quality checks */}
          {(result.ats_score != null || result.ai_check_passed != null) && (
            <div className="flex flex-wrap gap-2 justify-center sm:justify-start mb-4 text-xs">
              {result.ats_score != null && (
                <span
                  title="Насколько резюме читаемо системами автоматического отбора (ATS) — структура, ключевые слова, форматы"
                  className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1"
                  style={{ background: 'var(--bg-2)', color: 'hsl(var(--foreground) / 0.7)' }}
                >
                  ATS-проходимость{' '}
                  <strong style={{ color: result.ats_score >= 70 ? 'var(--ok)' : result.ats_score >= 40 ? 'var(--warn)' : 'var(--bad)' }}>
                    {result.ats_score}%
                  </strong>
                </span>
              )}
              {result.ai_check_passed != null && (
                <span
                  title="Проверяем итоговый текст на следы AI-генерации — клише, шаблонные фразы"
                  className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1"
                  style={{
                    background: result.ai_check_passed ? 'var(--ok-soft)' : 'var(--warn-soft)',
                    color: result.ai_check_passed ? 'var(--ok)' : 'var(--warn)',
                  }}
                >
                  {result.ai_check_passed ? '✓ Без AI-маркеров' : '⚠ AI-маркеры найдены'}
                </span>
              )}
            </div>
          )}

          {/* Keywords from vacancy */}
          {result.keywords.length > 0 && (
            <div>
              <div className="text-[11px] uppercase tracking-[0.12em] mb-2" style={{ color: 'hsl(var(--foreground) / 0.5)' }}>
                Ключевые слова из вакансии
              </div>
              <div className="flex flex-wrap gap-1.5 justify-center sm:justify-start">
                {result.keywords.slice(0, 8).map((k) => (
                  <span
                    key={k}
                    className="inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-medium"
                    style={{ background: 'var(--bg-2)', color: 'hsl(var(--foreground) / 0.75)', border: '1px solid var(--ink-line)' }}
                  >
                    {k}
                  </span>
                ))}
                {result.keywords.length > 8 && (
                  <span className="text-[11px] px-2 py-0.5" style={{ color: 'hsl(var(--foreground) / 0.5)' }}>
                    +{result.keywords.length - 8}
                  </span>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Strengths + Gaps */}
      <div className="grid gap-4 sm:grid-cols-2">
        <CollapsibleList
          title="Сильные стороны"
          items={result.strong_points}
          tone="ok"
          emptyText="Сильные стороны не выявлены"
        />
        <CollapsibleList
          title="Пробелы и риски"
          items={result.gaps}
          tone="bad"
          emptyText="Пробелов не выявлено"
        />
      </div>

      {/* Adapted resume section */}
      <div className="space-y-4 pt-2">
        <h2 className="text-[18px] font-semibold tracking-tight" style={{ letterSpacing: '-0.015em' }}>
          Адаптированное резюме
        </h2>

        {isPaid ? (
          <ResultContent resultId={result.id} resume={result.rewritten_resume} coverLetter={result.cover_letter ?? null} />
        ) : (
          <>
            <ResultTeaserTabs name={teaser.name} title={teaser.title} />

            {/* Paywall card */}
            <div
              className="rounded-2xl px-5 sm:px-7 py-6 sm:py-7 flex flex-col sm:flex-row items-center gap-5 justify-between"
              style={{ background: 'var(--surface)', border: '1px solid var(--ink-line-strong)' }}
            >
              <div className="text-center sm:text-left">
                <h3 className="font-semibold text-[17px] sm:text-[18px] tracking-tight mb-1.5" style={{ letterSpacing: '-0.015em' }}>
                  Полный пакет файлов
                </h3>
                <p className="text-[14px] leading-relaxed" style={{ color: 'hsl(var(--foreground) / 0.65)' }}>
                  PDF резюме, текстовая версия для hh.ru и сопроводительное письмо. Имя файла удобно для HR — с датой, ФИО и должностью.
                </p>
              </div>
              <ResultPaywall resultId={result.id} isPaid={false} />
            </div>
          </>
        )}
      </div>
    </div>
  )
}

