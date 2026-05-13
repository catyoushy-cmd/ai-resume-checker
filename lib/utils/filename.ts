import type { RewrittenResume } from '@/types'

type ArtifactType = 'pdf' | 'hh' | 'cover' | 'bundle'

/**
 * Строит имя файла, удобное HR для поиска и сортировки:
 *   "2026-05-09 Иванов Иван — Senior Frontend.pdf"
 *   "2026-05-09 Иванов Иван — Senior Frontend (hh).txt"
 *   "2026-05-09 Иванов Иван — Senior Frontend (письмо).txt"
 *   "2026-05-09 Иванов Иван — Senior Frontend.zip"
 *
 * Если дата не передана — берётся текущая.
 * Все части санитизируются: убираются path-небезопасные символы и
 * лишние пробелы. Длина каждой части ограничена 60 символами.
 */
export function buildResumeFilename(
  resume: RewrittenResume,
  type: ArtifactType,
  createdAt?: string,
): string {
  const date = formatDate(createdAt)
  const name = sanitize(resume.personalInfo.name)
  const title = sanitize(resume.personalInfo.title)

  const parts = [date, name, '—', title].filter(Boolean)
  const base = parts.join(' ')

  switch (type) {
    case 'pdf':
      return `${base}.pdf`
    case 'hh':
      return `${base} (hh).txt`
    case 'cover':
      return `${base} (письмо).txt`
    case 'bundle':
      return `${base}.zip`
  }
}

function sanitize(raw: string): string {
  if (!raw) return ''
  return raw
    // Удаляем символы, недопустимые в именах файлов (Windows + Unix)
    .replace(/[<>:"/\\|?*\x00-\x1F]/g, '')
    // Заменяем длинное и среднее тире на дефис, чтобы не путать с разделителем
    .replace(/[—–]/g, '-')
    // Сжимаем пробелы
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 60)
}

function formatDate(iso?: string): string {
  const d = iso ? new Date(iso) : new Date()
  if (isNaN(d.getTime())) return ''
  const yyyy = d.getFullYear()
  const mm = String(d.getMonth() + 1).padStart(2, '0')
  const dd = String(d.getDate()).padStart(2, '0')
  return `${yyyy}-${mm}-${dd}`
}
