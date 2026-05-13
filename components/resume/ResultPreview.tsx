'use client'

import type { ResultRow } from '@/types'

type Props = {
  result: ResultRow
  isPaid: boolean
}

export default function ResultPreview({ result, isPaid }: Props) {
  const { rewritten_resume: r, strong_points, gaps, keywords } = result

  return (
    <div className="space-y-6">
      {/* Карточки анализа */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border bg-green-50 p-4">
          <p className="text-xs font-semibold text-green-700 mb-1">Сильные стороны</p>
          <ul className="text-sm space-y-1">
            {strong_points.map((p, i) => <li key={i} className="text-green-800">· {p}</li>)}
          </ul>
        </div>
        <div className="rounded-xl border bg-orange-50 p-4">
          <p className="text-xs font-semibold text-orange-700 mb-1">Пробелы</p>
          <ul className="text-sm space-y-1">
            {gaps.map((g, i) => <li key={i} className="text-orange-800">· {g}</li>)}
          </ul>
        </div>
        <div className="rounded-xl border bg-blue-50 p-4">
          <p className="text-xs font-semibold text-blue-700 mb-1">Добавлены ключевые слова</p>
          <div className="flex flex-wrap gap-1.5 mt-1">
            {keywords.map((k, i) => (
              <span key={i} className="text-xs bg-blue-100 text-blue-800 rounded px-2 py-0.5">{k}</span>
            ))}
          </div>
        </div>
      </div>

      {/* Адаптированное резюме */}
      <div className="relative rounded-xl border bg-white p-6 space-y-5">
        {/* Шапка */}
        <div>
          <h2 className="text-xl font-bold">{r.personalInfo.name}</h2>
          <p className="text-primary font-medium">{r.personalInfo.title}</p>
          <div className="flex flex-wrap gap-x-4 gap-y-1 mt-1 text-sm text-muted-foreground">
            {Object.entries(r.personalInfo.contacts).filter(([, v]) => v).map(([k, v]) => (
              <span key={k}>{v}</span>
            ))}
          </div>
        </div>

        {/* Summary */}
        <div>
          <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground mb-1">О себе</h3>
          <p className="text-sm">{r.summary}</p>
        </div>

        {/* Опыт — первые 2 позиции всегда видны */}
        <div>
          <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground mb-2">Опыт работы</h3>
          <div className="space-y-4">
            {r.experience.map((e, i) => (
              <div key={i}>
                <div className="flex justify-between items-baseline">
                  <p className="font-medium text-sm">{e.role} — {e.company}</p>
                  <p className="text-xs text-muted-foreground">{e.period}</p>
                </div>
                <ul className="mt-1 space-y-0.5 text-sm list-disc list-inside text-muted-foreground">
                  {e.achievements.map((a, j) => <li key={j}>{a}</li>)}
                </ul>
              </div>
            ))}
          </div>
        </div>

        {/* Blur-paywall: перекрывает нижние ~60% если не оплачено */}
        {!isPaid && (
          <div className="absolute bottom-0 left-0 right-0 h-[60%] rounded-b-xl
                          bg-gradient-to-t from-white via-white/90 to-transparent
                          flex items-end justify-center pb-8 pointer-events-none">
            <p className="text-sm font-medium text-muted-foreground pointer-events-auto">
              Скачайте полное резюме в PDF ↓
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
