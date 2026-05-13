import type { RewrittenResume } from '@/types'

/**
 * Форматирует резюме под удобную вставку в форму hh.ru.
 * Возвращает один plain-text файл с секциями, разделёнными === заголовками ===.
 * Каждую секцию пользователь копирует в соответствующее поле на hh.ru.
 */
export function formatHhText(resume: RewrittenResume): string {
  const sections: string[] = []

  // ── Header ──
  sections.push(
    [
      `=== ${resume.personalInfo.name.toUpperCase()} ===`,
      `Должность: ${resume.personalInfo.title}`,
    ].join('\n'),
  )

  // ── Contacts ──
  const contacts = Object.entries(resume.personalInfo.contacts)
    .filter(([, v]) => v)
    .map(([k, v]) => `${prettyContactKey(k)}: ${v}`)
  if (contacts.length > 0) {
    sections.push(['=== КОНТАКТЫ ===', ...contacts].join('\n'))
  }

  // ── Summary (с контактами в конце для удобства HR) ──
  if (resume.summary || contacts.length > 0) {
    const aboutLines: string[] = ['=== О СЕБЕ ===']
    if (resume.summary) aboutLines.push(resume.summary)
    if (contacts.length > 0) {
      if (resume.summary) aboutLines.push('')
      aboutLines.push('Контакты для связи:')
      aboutLines.push(...contacts.map((c) => `• ${c}`))
    }
    sections.push(aboutLines.join('\n'))
  }

  // ── Experience ──
  if (resume.experience.length > 0) {
    const expBlocks = resume.experience.map((exp) => {
      const head = `${exp.role} — ${exp.company} (${exp.period})`
      const bullets = exp.achievements.map((a) => `• ${a}`).join('\n')
      return [head, bullets].filter(Boolean).join('\n')
    })
    sections.push(['=== ОПЫТ РАБОТЫ ===', expBlocks.join('\n\n')].join('\n'))
  }

  // ── Skills ──
  if (resume.skills.length > 0) {
    sections.push(['=== КЛЮЧЕВЫЕ НАВЫКИ ===', resume.skills.join(', ')].join('\n'))
  }

  // ── Education ──
  if (resume.education.length > 0) {
    const eduLines = resume.education.map(
      (e) => `${e.institution} — ${e.degree}${e.year ? `, ${e.year}` : ''}`,
    )
    sections.push(['=== ОБРАЗОВАНИЕ ===', eduLines.join('\n')].join('\n'))
  }

  return sections.join('\n\n')
}

function prettyContactKey(key: string): string {
  const map: Record<string, string> = {
    email: 'Email',
    phone: 'Телефон',
    location: 'Город',
    linkedin: 'LinkedIn',
    github: 'GitHub',
    telegram: 'Telegram',
    site: 'Сайт',
  }
  return map[key.toLowerCase()] ?? key
}
