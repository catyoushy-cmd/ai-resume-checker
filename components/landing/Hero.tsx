import Link from 'next/link'

export default function Hero() {
  return (
    <section className="px-5 sm:px-6 pt-14 sm:pt-20 pb-14 sm:pb-20" style={{ borderBottom: '1px solid var(--ink-line)' }}>
      <div className="container mx-auto max-w-6xl">
        <div className="grid grid-cols-1 lg:grid-cols-[1.1fr_1fr] gap-10 lg:gap-14 items-center">

          {/* Left column */}
          <div className="fade-up">
            <div
              className="inline-flex items-center gap-2 rounded-full px-3 py-1.5 mb-7 text-xs"
              style={{ border: '1px solid var(--ink-line-strong)', background: 'var(--surface)', color: 'hsl(var(--foreground))' }}
            >
              <span className="w-1.5 h-1.5 rounded-full" style={{ background: 'var(--ok)', boxShadow: '0 0 0 3px var(--ok-soft)' }} />
              На русском · PDF, DOCX, DOC
            </div>

            <h1 className="text-[34px] sm:text-5xl lg:text-6xl font-semibold tracking-tight leading-[1.05] mb-6" style={{ textWrap: 'balance', letterSpacing: '-0.03em' } as React.CSSProperties}>
              Резюме под вакансию{' '}
              <em className="not-italic" style={{ color: 'var(--accent-raw)' }}>за 60 секунд</em>
            </h1>

            <p className="text-[16px] sm:text-[17px] max-w-xl mb-8 leading-relaxed" style={{ color: 'hsl(var(--foreground) / 0.72)' }}>
              Загрузите резюме и описание вакансии — AI оценит совпадение, подсветит пробелы и подскажет, что усилить.
              Аудит бесплатно, финальный пакет (PDF, версия для hh.ru, сопроводительное) — за 149 ₽.
            </p>

            <div className="flex items-center gap-5 flex-wrap">
              <Link
                href="/app"
                className="inline-flex items-center gap-2 rounded-[10px] px-6 py-3.5 text-[15px] font-medium text-white transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
                style={{ background: 'var(--accent-raw)', boxShadow: 'var(--shadow-md)' }}
              >
                Проверить резюме
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/>
                </svg>
              </Link>
              <div className="flex items-center gap-3 text-sm" style={{ color: 'hsl(var(--foreground) / 0.6)' }}>
                <span>Без регистрации</span>
                <span className="w-1 h-1 rounded-full" style={{ background: 'hsl(var(--foreground) / 0.3)' }} />
                <span>~60 секунд</span>
              </div>
            </div>
          </div>

          {/* Right column — demo video */}
          <DemoVideo />
        </div>
      </div>
    </section>
  )
}

function DemoVideo() {
  // Drop demo.mp4 into /public/landing/demo.mp4 to replace placeholder.
  return (
    <div className="relative w-full aspect-[4/3] rounded-[16px] overflow-hidden fade-up" style={{ border: '1px solid var(--ink-line-strong)', background: 'var(--surface-2)', boxShadow: 'var(--shadow-lg)' }}>
      <video
        autoPlay
        muted
        loop
        playsInline
        preload="metadata"
        className="absolute inset-0 w-full h-full object-cover"
        poster="/landing/demo-poster.jpg"
      >
        <source src="/landing/demo.mp4" type="video/mp4" />
      </video>

      {/* Fallback shown if video missing — shows a stylized resume mockup */}
      <div className="absolute inset-0 flex items-center justify-center" aria-hidden>
        <div className="text-center px-6">
          <div className="w-14 h-14 rounded-full mx-auto mb-4 grid place-items-center" style={{ background: 'var(--accent-soft)', border: '1px solid var(--accent-line)' }}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="var(--accent-raw)">
              <polygon points="6,4 20,12 6,20" />
            </svg>
          </div>
          <div className="text-sm font-medium mb-1">Демо появится здесь</div>
          <div className="text-xs" style={{ color: 'hsl(var(--foreground) / 0.55)' }}>30-секундный обзор интерфейса</div>
        </div>
      </div>
    </div>
  )
}
