import type { RewrittenResume } from '@/types'

// ---------------------------------------------------------------------------
// HTML escaping — обязательно для пользовательских данных в innerHTML
// ---------------------------------------------------------------------------

function esc(str: string | undefined | null): string {
  if (!str) return ''
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

// ---------------------------------------------------------------------------
// Contact icon glyphs — Unicode чтобы не тянуть внешние ресурсы
// ---------------------------------------------------------------------------

const CONTACT_ICONS: Record<string, string> = {
  email: '✉',
  phone: '✆',
  location: '⌖',
  linkedin: 'in',
  github: '⎇',
  telegram: '✈',
  site: '⊕',
}

function contactIcon(key: string): string {
  return CONTACT_ICONS[key.toLowerCase()] ?? '·'
}

// ---------------------------------------------------------------------------
// Section building helpers
// ---------------------------------------------------------------------------

function section(title: string, body: string): string {
  return `
    <section class="section">
      <h2 class="section-title">${esc(title)}</h2>
      ${body}
    </section>`
}

function buildContacts(contacts: Record<string, string | undefined>): string {
  const items = Object.entries(contacts)
    .filter(([, v]) => v)
    .map(
      ([k, v]) => `
      <span class="contact-item">
        <span class="contact-icon">${contactIcon(k)}</span>
        <span>${esc(v)}</span>
      </span>`,
    )
    .join('')

  return items ? `<div class="contacts">${items}</div>` : ''
}

function buildExperience(experience: RewrittenResume['experience']): string {
  if (!experience.length) return ''

  const items = experience
    .map(
      (e) => `
      <div class="exp-item">
        <div class="exp-header">
          <div class="exp-left">
            <span class="exp-role">${esc(e.role)}</span>
            <span class="exp-company"> · ${esc(e.company)}</span>
          </div>
          <span class="exp-period">${esc(e.period)}</span>
        </div>
        ${
          e.achievements.length
            ? `<ul class="achievements">
                ${e.achievements.map((a) => `<li>${esc(a)}</li>`).join('')}
               </ul>`
            : ''
        }
      </div>`,
    )
    .join('')

  return section('Опыт работы', items)
}

function buildSkills(skills: string[]): string {
  if (!skills.length) return ''

  const chips = skills
    .map((s) => `<span class="skill">${esc(s)}</span>`)
    .join('')

  return section('Навыки', `<div class="skills">${chips}</div>`)
}

function buildEducation(education: RewrittenResume['education']): string {
  if (!education.length) return ''

  const items = education
    .map(
      (e) => `
      <div class="edu-item">
        <span class="edu-institution">${esc(e.institution)}</span>
        <span class="edu-sep"> · </span>
        <span class="edu-degree">${esc(e.degree)}</span>
        ${e.year ? `<span class="edu-year">${esc(e.year)}</span>` : ''}
      </div>`,
    )
    .join('')

  return section('Образование', items)
}

// ---------------------------------------------------------------------------
// Main template
// ---------------------------------------------------------------------------

export function buildResumeHtml(resume: RewrittenResume): string {
  const { personalInfo, summary, experience, skills, education } = resume

  return `<!DOCTYPE html>
<html lang="ru">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <!--
    Inter from Google Fonts.
    waitUntil:'networkidle0' в Puppeteer дожидается загрузки шрифта.
    Если нет сети — gracefully fallback на system-ui.
  -->
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
  <style>
    /* ── Reset ── */
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

    /* ── Base ── */
    html { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    body {
      font-family: 'Inter', system-ui, -apple-system, sans-serif;
      font-size: 10pt;
      line-height: 1.6;
      color: #1e293b;
      background: #ffffff;
    }

    /* ── Page wrapper — поля задаются в Puppeteer, wrapper только для отступов внутри ── */
    .page { width: 100%; }

    /* ── Header ── */
    .header {
      padding-bottom: 14px;
      margin-bottom: 20px;
      border-bottom: 2.5px solid #2563eb;
    }
    .name {
      font-size: 24pt;
      font-weight: 700;
      color: #0f172a;
      letter-spacing: -0.5px;
      line-height: 1.15;
    }
    .job-title {
      font-size: 11.5pt;
      font-weight: 500;
      color: #2563eb;
      margin-top: 3px;
    }

    /* ── Contacts ── */
    .contacts {
      display: flex;
      flex-wrap: wrap;
      gap: 6px 16px;
      margin-top: 10px;
    }
    .contact-item {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      font-size: 8.5pt;
      color: #475569;
    }
    .contact-icon {
      font-size: 9pt;
      color: #2563eb;
      width: 13px;
      text-align: center;
      flex-shrink: 0;
    }

    /* ── Sections ── */
    .section { margin-top: 18px; }
    .section-title {
      font-size: 7pt;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 1.8px;
      color: #2563eb;
      padding-bottom: 5px;
      margin-bottom: 10px;
      border-bottom: 1px solid #e2e8f0;
    }

    /* ── Summary ── */
    .summary {
      font-size: 9.5pt;
      color: #475569;
      line-height: 1.65;
    }

    /* ── Experience ── */
    .exp-item { margin-bottom: 13px; }
    .exp-item:last-child { margin-bottom: 0; }

    .exp-header {
      display: flex;
      justify-content: space-between;
      align-items: baseline;
      gap: 8px;
      margin-bottom: 4px;
      flex-wrap: wrap;
    }
    .exp-left { flex: 1; min-width: 0; }
    .exp-role { font-size: 10pt; font-weight: 600; color: #0f172a; }
    .exp-company { font-size: 9.5pt; color: #64748b; }
    .exp-period {
      font-size: 8.5pt;
      color: #94a3b8;
      white-space: nowrap;
      flex-shrink: 0;
    }

    .achievements { list-style: none; padding: 0; margin: 0; }
    .achievements li {
      position: relative;
      padding-left: 14px;
      font-size: 9pt;
      color: #475569;
      margin-bottom: 2px;
      line-height: 1.55;
    }
    .achievements li::before {
      content: '—';
      position: absolute;
      left: 0;
      color: #2563eb;
      font-weight: 700;
      font-size: 8pt;
      top: 1px;
    }

    /* ── Skills ── */
    .skills { display: flex; flex-wrap: wrap; gap: 5px; }
    .skill {
      background: #eff6ff;
      color: #1d4ed8;
      border: 1px solid #bfdbfe;
      border-radius: 4px;
      padding: 2px 9px;
      font-size: 8.5pt;
      font-weight: 500;
      white-space: nowrap;
    }

    /* ── Education ── */
    .edu-item { margin-bottom: 6px; font-size: 9.5pt; }
    .edu-item:last-child { margin-bottom: 0; }
    .edu-institution { font-weight: 600; color: #0f172a; }
    .edu-sep { color: #cbd5e1; }
    .edu-degree { color: #475569; }
    .edu-year {
      display: inline-block;
      margin-left: 6px;
      font-size: 8.5pt;
      color: #94a3b8;
    }

    /* ── Print safety ── */
    @media print {
      body { -webkit-print-color-adjust: exact; }
    }
  </style>
</head>
<body>
  <div class="page">

    <!-- Header -->
    <header class="header">
      <h1 class="name">${esc(personalInfo.name)}</h1>
      <p class="job-title">${esc(personalInfo.title)}</p>
      ${buildContacts(personalInfo.contacts)}
    </header>

    <!-- Summary -->
    ${
      summary
        ? section('О себе', `<p class="summary">${esc(summary)}</p>`)
        : ''
    }

    <!-- Experience -->
    ${buildExperience(experience)}

    <!-- Skills -->
    ${buildSkills(skills)}

    <!-- Education -->
    ${buildEducation(education)}

  </div>
</body>
</html>`
}
