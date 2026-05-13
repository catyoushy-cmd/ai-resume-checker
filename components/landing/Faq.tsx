'use client'

import { useState } from 'react'

const faqs = [
  {
    q: 'Аудит правда бесплатный?',
    a: 'Да. Загрузка резюме, анализ совпадения с вакансией, сильные стороны, пробелы и ключевые слова — без оплаты и без регистрации. Платным остаётся только финальный пакет файлов: 149 ₽ за PDF + версия для hh.ru + сопроводительное.',
  },
  {
    q: 'AI не выдумает то, чего у меня нет в резюме?',
    a: 'Нет. В промпте есть жёсткий запрет добавлять навыки, компании, даты или цифры, которых не было в исходном резюме. Модель только переформулирует и расставляет акценты — факты не сочиняет.',
  },
  {
    q: 'Какие форматы резюме поддерживаются?',
    a: 'PDF, DOCX и DOC. Если у вас старый бинарный .doc и парсер ругается — проще пересохранить в .docx из Word или Google Документов.',
  },
  {
    q: 'На каком языке работает сервис?',
    a: 'Резюме и вакансии могут быть на русском или английском. Финальный документ будет на том же языке, что и оригинал резюме.',
  },
  {
    q: 'Сколько ждать результат?',
    a: 'Аудит появляется через 20-30 секунд. Если оплачиваете финальный пакет — ещё 30 секунд на генерацию PDF и сопроводительного.',
  },
  {
    q: 'Что с оплатой и возвратом?',
    a: 'Оплата через ЮKassa — карта, СБП, кошельки. Если файлы по какой-то причине не сгенерировались — пишите на support, вернём деньги.',
  },
]

export default function Faq() {
  const [open, setOpen] = useState<number | null>(0)

  return (
    <section className="px-5 sm:px-6 py-16 sm:py-24">
      <div className="container mx-auto max-w-3xl">
        <div className="mb-10 sm:mb-14">
          <div className="text-xs font-medium uppercase tracking-[0.14em] mb-4" style={{ color: 'var(--accent-raw)' }}>
            Частые вопросы
          </div>
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-semibold tracking-tight" style={{ letterSpacing: '-0.025em', textWrap: 'balance' } as React.CSSProperties}>
            Что обычно спрашивают
          </h2>
        </div>

        <div className="rounded-2xl overflow-hidden" style={{ border: '1px solid var(--ink-line)', background: 'var(--surface)' }}>
          {faqs.map((f, i) => {
            const isOpen = open === i
            return (
              <div
                key={f.q}
                style={{ borderTop: i === 0 ? 'none' : '1px solid var(--ink-line)' }}
              >
                <button
                  type="button"
                  onClick={() => setOpen(isOpen ? null : i)}
                  className={`w-full flex items-center justify-between gap-4 px-5 sm:px-6 py-4 sm:py-5 text-left transition-colors focus-visible:outline-none ${isOpen ? '' : 'hover:bg-[var(--surface-2)] focus-visible:bg-[var(--surface-2)]'}`}
                  aria-expanded={isOpen}
                >
                  <span className="text-[15px] sm:text-[16px] font-medium leading-snug">{f.q}</span>
                  <span
                    className="shrink-0 w-7 h-7 rounded-full grid place-items-center transition-transform"
                    style={{
                      background: isOpen ? 'var(--accent-raw)' : 'var(--bg-2)',
                      color: isOpen ? '#fff' : 'hsl(var(--foreground) / 0.6)',
                      transform: isOpen ? 'rotate(45deg)' : 'rotate(0)',
                    }}
                  >
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                      <line x1="12" y1="5" x2="12" y2="19" />
                      <line x1="5" y1="12" x2="19" y2="12" />
                    </svg>
                  </span>
                </button>
                <div
                  className="overflow-hidden transition-all"
                  style={{
                    maxHeight: isOpen ? 240 : 0,
                    opacity: isOpen ? 1 : 0,
                  }}
                >
                  <p className="px-5 sm:px-6 pb-5 text-[14px] sm:text-[15px] leading-relaxed" style={{ color: 'hsl(var(--foreground) / 0.72)' }}>
                    {f.a}
                  </p>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
