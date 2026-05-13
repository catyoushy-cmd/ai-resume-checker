const steps = [
  {
    num: '01',
    title: 'Загружаете резюме и вакансию',
    desc: 'PDF, DOCX или DOC. Текст вакансии — копипаст из hh, LinkedIn или Telegram-канала. Ничего настраивать не нужно.',
  },
  {
    num: '02',
    title: 'AI находит совпадения и пробелы',
    desc: 'Score по навыкам, опыту, достижениям и стилю. Что у вас сильно, чего не хватает, какие ключевые слова из вакансии добавить.',
  },
  {
    num: '03',
    title: 'Получаете адаптированную версию',
    desc: 'PDF под вакансию, текстовая версия для hh.ru и сопроводительное письмо. Без выдумок — только то, что было в исходном резюме.',
  },
]

export default function HowItWorks() {
  return (
    <section id="how" className="px-5 sm:px-6 py-16 sm:py-24" style={{ borderBottom: '1px solid var(--ink-line)' }}>
      <div className="container mx-auto max-w-6xl">
        <div className="max-w-2xl mb-10 sm:mb-14">
          <div className="text-xs font-medium uppercase tracking-[0.14em] mb-4" style={{ color: 'var(--accent-raw)' }}>
            Как это работает
          </div>
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-semibold tracking-tight mb-4" style={{ letterSpacing: '-0.025em', textWrap: 'balance' } as React.CSSProperties}>
            Три шага от резюме до отклика
          </h2>
          <p className="text-[16px] sm:text-[17px] leading-relaxed" style={{ color: 'hsl(var(--foreground) / 0.72)' }}>
            Аудит и рекомендации — бесплатно, без регистрации. Финальный пакет файлов — за 149 ₽.
          </p>
        </div>

        <div className="grid gap-4 sm:gap-5 sm:grid-cols-3">
          {steps.map((s, i) => (
            <div
              key={s.num}
              className="rounded-2xl p-6 sm:p-7 fade-up hover-lift"
              style={{ border: '1px solid var(--ink-line)', background: 'var(--surface)', animationDelay: `${i * 80}ms` }}
            >
              <div className="text-3xl font-semibold tracking-tight mb-4" style={{ color: 'var(--accent-raw)', letterSpacing: '-0.02em' }}>
                {s.num}
              </div>
              <h3 className="text-[18px] sm:text-[19px] font-semibold tracking-tight mb-2" style={{ letterSpacing: '-0.015em' }}>
                {s.title}
              </h3>
              <p className="text-[14px] leading-relaxed" style={{ color: 'hsl(var(--foreground) / 0.7)' }}>{s.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
