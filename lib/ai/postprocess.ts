import type { RewrittenResume } from '@/types'

// ---------------------------------------------------------------------------
// Stop-word lists — признаки AI-генерации
// ---------------------------------------------------------------------------

const STOP_WORDS_RU = [
  'успешно', 'эффективно', 'комплексно', 'качественно', 'проактивно',
  'оперативно', 'результативно', 'активно', 'динамично',
  'являюсь', 'обладаю опытом', 'обладаю компетенци', 'имею компетенци',
  'осуществлял', 'осуществляю', 'обеспечивал', 'обеспечиваю',
  'произвожу', 'производил', 'стрессоустойчив', 'высококвалифицирован',
  'результато-ориентирован', 'клиентоориентирован',
]

const STOP_WORDS_EN = [
  'spearheaded', 'leveraged', 'synergy', 'robust', 'passionate',
  'results-driven', 'results-oriented', 'dynamic', 'go-getter',
  'hardworking', 'motivated', 'innovative',
]

const ALL_STOP_WORDS = [...STOP_WORDS_RU, ...STOP_WORDS_EN]

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function extractAllText(resume: RewrittenResume): string {
  const parts: string[] = [
    resume.personalInfo.name,
    resume.personalInfo.title,
    resume.summary,
    ...resume.skills,
    ...resume.experience.flatMap((e) => [e.role, e.company, ...e.achievements]),
    ...resume.education.map((e) => `${e.institution} ${e.degree}`),
  ]
  return parts.join(' ').toLowerCase()
}

// ---------------------------------------------------------------------------
// ATS score: % ключевых слов из вакансии, реально вошедших в резюме
// ---------------------------------------------------------------------------

export function computeAtsScore(resume: RewrittenResume, keywords: string[]): number {
  if (!keywords.length) return 100

  const text = extractAllText(resume)
  const found = keywords.filter((kw) => text.includes(kw.toLowerCase().trim()))
  return Math.round((found.length / keywords.length) * 100)
}

// ---------------------------------------------------------------------------
// AI-check: true если ни одно стоп-слово не обнаружено в тексте резюме
// ---------------------------------------------------------------------------

export function computeAiCheckPassed(resume: RewrittenResume): boolean {
  const text = extractAllText(resume)
  return !ALL_STOP_WORDS.some((w) => text.includes(w.toLowerCase()))
}

// ---------------------------------------------------------------------------
// Light text cleanup — безопасные замены, не меняющие смысл
// ---------------------------------------------------------------------------

const SAFE_REPLACEMENTS: [RegExp, string][] = [
  // Наречия-паразиты перед глаголами (только в начале bullet или после запятой)
  [/\bуспешно\s+/gi, ''],
  [/\bэффективно\s+/gi, ''],
  [/\bпроактивно\s+/gi, ''],
  [/\bоперативно\s+/gi, ''],
  [/\bкачественно\s+/gi, ''],
  [/\bкомплексно\s+/gi, ''],
  // Пустые связки
  [/\bв рамках выполнения\b/gi, 'при'],
  [/\bс целью повышения\b/gi, 'для'],
  [/\bосуществлял разработку\b/gi, 'разрабатывал'],
  [/\bпроизводил разработку\b/gi, 'разрабатывал'],
  [/\bобеспечивал функционирование\b/gi, 'поддерживал'],
]

function cleanString(s: string): string {
  return SAFE_REPLACEMENTS.reduce((acc, [re, replacement]) => acc.replace(re, replacement), s)
    .replace(/\s{2,}/g, ' ')
    .trim()
}

export function applyPostProcess(resume: RewrittenResume): RewrittenResume {
  return {
    ...resume,
    personalInfo: {
      ...resume.personalInfo,
      title: cleanString(resume.personalInfo.title),
    },
    summary: cleanString(resume.summary),
    experience: resume.experience.map((exp) => ({
      ...exp,
      role: cleanString(exp.role),
      achievements: exp.achievements.map(cleanString),
    })),
  }
}
