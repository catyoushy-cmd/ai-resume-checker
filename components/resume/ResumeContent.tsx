import type { RewrittenResume, ResumeExperience } from '@/types'

export default function ResumeContent({ resume }: { resume: RewrittenResume }) {
  const contacts = Object.entries(resume.personalInfo.contacts)
    .filter(([, v]) => v)
    .map(([, v]) => v as string)

  return (
    <div className="p-6 sm:p-8 space-y-6 font-sans text-sm leading-relaxed select-text">
      {/* Header */}
      <div className="pb-4" style={{ borderBottom: '2px solid var(--accent-raw)' }}>
        <h2 className="text-2xl font-bold tracking-tight" style={{ letterSpacing: '-0.02em' }}>
          {resume.personalInfo.name}
        </h2>
        <p className="text-base font-medium mt-0.5" style={{ color: 'var(--accent-raw)' }}>
          {resume.personalInfo.title}
        </p>
        {contacts.length > 0 && (
          <p className="text-xs mt-2" style={{ color: 'hsl(var(--foreground) / 0.6)' }}>
            {contacts.join('  ·  ')}
          </p>
        )}
      </div>

      {resume.summary && (
        <Section title="О себе">
          <p style={{ color: 'hsl(var(--foreground) / 0.85)' }}>{resume.summary}</p>
        </Section>
      )}

      {resume.experience.length > 0 && (
        <Section title="Опыт работы">
          <div className="space-y-5">
            {resume.experience.map((exp, i) => (
              <ExperienceItem key={i} exp={exp} />
            ))}
          </div>
        </Section>
      )}

      {resume.skills.length > 0 && (
        <Section title="Навыки">
          <div className="flex flex-wrap gap-1.5">
            {resume.skills.map((skill) => (
              <span
                key={skill}
                className="rounded-md px-2.5 py-1 text-xs font-medium"
                style={{ background: 'var(--accent-soft)', color: 'var(--accent-raw)' }}
              >
                {skill}
              </span>
            ))}
          </div>
        </Section>
      )}

      {resume.education.length > 0 && (
        <Section title="Образование">
          <div className="space-y-2">
            {resume.education.map((edu, i) => (
              <div key={i}>
                <span className="font-medium">{edu.institution}</span>
                <span style={{ color: 'hsl(var(--foreground) / 0.65)' }}>
                  {' · '}{edu.degree}{edu.year && `, ${edu.year}`}
                </span>
              </div>
            ))}
          </div>
        </Section>
      )}
    </div>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="space-y-2.5">
      <h3 className="text-[11px] font-semibold uppercase tracking-[0.14em]" style={{ color: 'var(--accent-raw)' }}>
        {title}
      </h3>
      {children}
    </div>
  )
}

function ExperienceItem({ exp }: { exp: ResumeExperience }) {
  return (
    <div>
      <div className="flex items-baseline justify-between gap-4 flex-wrap">
        <div>
          <span className="font-semibold">{exp.role}</span>
          <span style={{ color: 'hsl(var(--foreground) / 0.65)' }}> · {exp.company}</span>
        </div>
        <span className="text-xs shrink-0" style={{ color: 'hsl(var(--foreground) / 0.55)' }}>
          {exp.period}
        </span>
      </div>
      {exp.achievements.length > 0 && (
        <ul className="mt-2 space-y-1 pl-4">
          {exp.achievements.map((a, i) => (
            <li key={i} className="list-disc" style={{ color: 'hsl(var(--foreground) / 0.85)' }}>
              {a}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
