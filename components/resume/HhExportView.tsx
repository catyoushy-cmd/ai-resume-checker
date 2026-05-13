'use client'

import { useState } from 'react'
import { Copy, Check } from 'lucide-react'
import type { RewrittenResume } from '@/types'

function CopyBlock({ label, text }: { label: string; text: string }) {
  const [copied, setCopied] = useState(false)

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {
      const el = document.createElement('textarea')
      el.value = text
      el.style.position = 'fixed'
      el.style.opacity = '0'
      document.body.appendChild(el)
      el.select()
      document.execCommand('copy')
      document.body.removeChild(el)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    }
  }

  return (
    <div
      className="rounded-xl overflow-hidden"
      style={{ background: 'var(--surface)', border: '1px solid var(--ink-line)' }}
    >
      <div
        className="flex items-center justify-between gap-3 px-4 py-2.5"
        style={{ borderBottom: '1px solid var(--ink-line)', background: 'var(--surface-2)' }}
      >
        <span className="text-[12px] font-semibold tracking-tight leading-snug min-w-0 break-words" style={{ color: 'hsl(var(--foreground) / 0.85)' }}>
          {label}
        </span>
        <button
          onClick={handleCopy}
          className="flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors shrink-0"
          style={
            copied
              ? { background: 'var(--ok-soft)', color: 'var(--ok)' }
              : { background: 'var(--surface)', color: 'hsl(var(--foreground) / 0.7)', border: '1px solid var(--ink-line)' }
          }
        >
          {copied
            ? <><Check className="h-3 w-3" /> Скопировано</>
            : <><Copy className="h-3 w-3" /> Скопировать</>
          }
        </button>
      </div>
      <pre className="px-4 py-3.5 text-sm whitespace-pre-wrap font-sans leading-relaxed select-text" style={{ color: 'hsl(var(--foreground) / 0.9)' }}>
        {text}
      </pre>
    </div>
  )
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <h3 className="text-[11px] uppercase tracking-[0.14em] font-semibold mt-2" style={{ color: 'var(--accent-raw)' }}>
      {children}
    </h3>
  )
}

function formatExperience(exp: RewrittenResume['experience'][number]): string {
  return exp.achievements.map((a) => `• ${a}`).join('\n')
}

export default function HhExportView({ resume }: { resume: RewrittenResume }) {
  const contacts = Object.values(resume.personalInfo.contacts)
    .filter(Boolean)
    .join('  ·  ')

  return (
    <div className="space-y-5">
      <p className="text-sm" style={{ color: 'hsl(var(--foreground) / 0.65)' }}>
        Скопируйте каждый блок отдельно и вставьте в соответствующее поле на hh.ru
      </p>

      <div className="space-y-3">
        <SectionTitle>Желаемая должность</SectionTitle>
        <CopyBlock label="Должность" text={resume.personalInfo.title} />
      </div>

      {contacts && (
        <div className="space-y-3">
          <SectionTitle>Контакты</SectionTitle>
          <CopyBlock label="Контакты одной строкой" text={contacts} />
        </div>
      )}

      {resume.experience.length > 0 && (
        <div className="space-y-3">
          <SectionTitle>Опыт работы — блоки достижений</SectionTitle>
          <div className="space-y-3">
            {resume.experience.map((exp, i) => (
              <CopyBlock
                key={i}
                label={`${exp.role} · ${exp.company} · ${exp.period}`}
                text={formatExperience(exp)}
              />
            ))}
          </div>
        </div>
      )}

      {resume.skills.length > 0 && (
        <div className="space-y-3">
          <SectionTitle>Ключевые навыки</SectionTitle>
          <CopyBlock
            label="Список навыков (через запятую)"
            text={resume.skills.join(', ')}
          />
        </div>
      )}

      {resume.education.length > 0 && (
        <div className="space-y-3">
          <SectionTitle>Образование</SectionTitle>
          <div className="space-y-3">
            {resume.education.map((edu, i) => (
              <CopyBlock
                key={i}
                label={edu.institution}
                text={`${edu.degree}${edu.year ? `, ${edu.year}` : ''}`}
              />
            ))}
          </div>
        </div>
      )}

      {resume.summary && (
        <div className="space-y-3">
          <SectionTitle>О себе</SectionTitle>
          <CopyBlock label="Описание" text={resume.summary} />
        </div>
      )}
    </div>
  )
}
