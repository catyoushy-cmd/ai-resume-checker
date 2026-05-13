const features = [
  'Резюме переписано под ключевые слова и формулировки вакансии',
  'Текстовая версия с разметкой, готовая для вставки в форму на hh.ru',
  'Сопроводительное письмо — короткое, по делу, без пафоса',
  'Без выдумок: AI работает только с тем, что было в оригинальном резюме',
  'Можно скачать всё одним архивом или по отдельности',
]

export default function WhatYouGet() {
  return (
    <section className="px-5 sm:px-6 py-16 sm:py-24" style={{ borderBottom: '1px solid var(--ink-line)' }}>
      <div className="container mx-auto max-w-6xl">
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_1.05fr] gap-10 lg:gap-16 items-center">
          {/* Left — copy + features */}
          <div>
            <div className="text-xs font-medium uppercase tracking-[0.14em] mb-4" style={{ color: 'var(--accent-raw)' }}>
              Что входит за 149 ₽
            </div>
            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-semibold tracking-tight mb-5" style={{ letterSpacing: '-0.025em', textWrap: 'balance' } as React.CSSProperties}>
              Три файла под одну вакансию
            </h2>
            <p className="text-[16px] sm:text-[17px] leading-relaxed mb-7" style={{ color: 'hsl(var(--foreground) / 0.72)' }}>
              Не нужно ничего настраивать вручную. Получаете готовый пакет, который можно отправить работодателю прямо сейчас.
            </p>

            <ul className="space-y-3.5">
              {features.map((f) => (
                <li key={f} className="flex items-start gap-3 text-[15px] leading-snug">
                  <span className="shrink-0 w-5 h-5 rounded-full grid place-items-center mt-0.5" style={{ background: 'var(--accent-soft)', color: 'var(--accent-raw)' }}>
                    <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                  </span>
                  <span style={{ color: 'hsl(var(--foreground) / 0.85)' }}>{f}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Right — stacked artifact previews */}
          <ArtifactStack />
        </div>
      </div>
    </section>
  )
}

function ArtifactStack() {
  return (
    <div className="relative w-full max-w-[480px] mx-auto aspect-[5/4] overflow-hidden">
      {/* Cover letter — back */}
      <div
        className="absolute rounded-[12px] overflow-hidden p-5 fade-up"
        style={{
          inset: '0 30% 40% 0',
          background: 'var(--surface)',
          border: '1px solid var(--ink-line-strong)',
          boxShadow: 'var(--shadow-md)',
          transform: 'rotate(-4deg)',
        }}
      >
        <div className="flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-[0.12em] mb-3" style={{ color: 'hsl(var(--foreground) / 0.55)' }}>
          <DocIcon /> Сопроводительное
        </div>
        <div className="space-y-1.5">
          <div className="skel-shimmer h-[5px] rounded" style={{ width: '92%' }} />
          <div className="skel-shimmer h-[5px] rounded" style={{ width: '86%' }} />
          <div className="skel-shimmer h-[5px] rounded" style={{ width: '78%' }} />
          <div className="skel-shimmer h-[5px] rounded" style={{ width: '70%' }} />
        </div>
      </div>

      {/* hh.ru — middle */}
      <div
        className="absolute rounded-[12px] overflow-hidden p-5 fade-up"
        style={{
          inset: '12% 0 22% 22%',
          background: 'var(--surface)',
          border: '1px solid var(--ink-line-strong)',
          boxShadow: 'var(--shadow-lg)',
          transform: 'rotate(2deg)',
          animationDelay: '80ms',
        }}
      >
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-[0.12em]" style={{ color: 'hsl(var(--foreground) / 0.55)' }}>
            <CodeIcon /> Версия для hh.ru
          </div>
          <span className="text-[9px] font-medium px-1.5 py-0.5 rounded" style={{ background: 'var(--bg-2)', color: 'hsl(var(--foreground) / 0.55)' }}>.txt</span>
        </div>
        <div className="space-y-1.5 font-mono text-[10px]" style={{ color: 'hsl(var(--foreground) / 0.7)' }}>
          <div>=== ОПЫТ ===</div>
          <div className="skel-shimmer h-[4px] rounded" style={{ width: '72%' }} />
          <div className="skel-shimmer h-[4px] rounded" style={{ width: '85%' }} />
          <div>=== НАВЫКИ ===</div>
          <div className="skel-shimmer h-[4px] rounded" style={{ width: '60%' }} />
        </div>
      </div>

      {/* PDF — front, most visible */}
      <div
        className="absolute rounded-[12px] overflow-hidden p-5 fade-up"
        style={{
          inset: '24% -4% 0 40%',
          background: 'var(--surface)',
          border: '1px solid var(--ink-line-strong)',
          boxShadow: 'var(--shadow-lg)',
          transform: 'rotate(5deg)',
          animationDelay: '160ms',
        }}
      >
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-[0.12em]" style={{ color: 'var(--accent-raw)' }}>
            <FileIcon /> PDF под вакансию
          </div>
          <span className="text-[9px] font-semibold px-1.5 py-0.5 rounded" style={{ background: 'var(--accent-soft)', color: 'var(--accent-raw)' }}>МАТЧ 86%</span>
        </div>
        <div className="text-[14px] font-semibold tracking-tight mb-1" style={{ letterSpacing: '-0.015em' }}>Иван Петров</div>
        <div className="text-[10px] mb-3" style={{ color: 'var(--accent-raw)' }}>Senior Frontend Engineer</div>
        <div className="space-y-1.5 mb-2.5">
          <div className="skel-shimmer h-[4px] rounded" style={{ width: '95%' }} />
          <div className="skel-shimmer h-[4px] rounded" style={{ width: '88%' }} />
          <div className="skel-shimmer h-[4px] rounded" style={{ width: '76%' }} />
        </div>
        <div className="flex flex-wrap gap-1">
          {['React', 'Next.js', 'TS', 'Node'].map((t) => (
            <span key={t} className="text-[9px] font-medium px-1.5 py-0.5 rounded" style={{ background: 'var(--accent-soft)', color: 'var(--accent-raw)', border: '1px solid var(--accent-line)' }}>{t}</span>
          ))}
        </div>
      </div>
    </div>
  )
}

function DocIcon() {
  return (
    <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <polyline points="14 2 14 8 20 8" />
    </svg>
  )
}
function CodeIcon() {
  return (
    <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="16 18 22 12 16 6" />
      <polyline points="8 6 2 12 8 18" />
    </svg>
  )
}
function FileIcon() {
  return (
    <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <polyline points="14 2 14 8 20 8" />
      <line x1="9" y1="13" x2="15" y2="13" />
      <line x1="9" y1="17" x2="13" y2="17" />
    </svg>
  )
}
