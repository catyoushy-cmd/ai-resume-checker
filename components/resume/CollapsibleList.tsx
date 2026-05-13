'use client'

import { useEffect, useRef, useState } from 'react'

type Tone = 'ok' | 'bad' | 'neutral'

type Props = {
  title: string
  items: string[]
  tone: Tone
  emptyText?: string
  initialLimit?: number
}

const TONE_STYLES: Record<Tone, { stroke: string }> = {
  ok: { stroke: 'var(--ok)' },
  bad: { stroke: 'var(--bad)' },
  neutral: { stroke: 'hsl(var(--foreground) / 0.55)' },
}

export default function CollapsibleList({ title, items, tone, emptyText, initialLimit = 5 }: Props) {
  const [expanded, setExpanded] = useState(false)
  const overflows = items.length > initialLimit
  const hiddenCount = items.length - initialLimit

  const overflowRef = useRef<HTMLUListElement>(null)
  const [overflowHeight, setOverflowHeight] = useState(0)

  // Measure the natural height of the overflow items so we can animate to it
  useEffect(() => {
    if (overflowRef.current) {
      setOverflowHeight(overflowRef.current.scrollHeight)
    }
  }, [items])

  const visible = items.slice(0, initialLimit)
  const hidden = items.slice(initialLimit)

  return (
    <div
      className="rounded-2xl p-5"
      style={{ background: 'var(--surface)', border: '1px solid var(--ink-line)' }}
    >
      <h4 className="flex items-center gap-2 text-xs uppercase tracking-[0.12em] mb-4" style={{ color: 'hsl(var(--foreground) / 0.55)' }}>
        <Icon tone={tone} />
        {title}
      </h4>

      {items.length === 0 ? (
        <p className="text-sm" style={{ color: 'hsl(var(--foreground) / 0.5)' }}>{emptyText ?? 'Ничего не найдено'}</p>
      ) : (
        <>
          <ul className="divide-y" style={{ borderColor: 'var(--ink-line)' }}>
            {visible.map((item, i) => (
              <li key={i} className="flex items-start gap-2.5 py-2.5 text-sm leading-relaxed">
                <Icon tone={tone} small />
                <span>{item}</span>
              </li>
            ))}
          </ul>

          {overflows && (
            <>
              <div
                style={{
                  maxHeight: expanded ? overflowHeight : 0,
                  overflow: 'hidden',
                  transition: 'max-height 280ms ease',
                }}
              >
                <ul ref={overflowRef} className="divide-y" style={{ borderColor: 'var(--ink-line)', borderTop: '1px solid var(--ink-line)' }}>
                  {hidden.map((item, i) => (
                    <li key={i} className="flex items-start gap-2.5 py-2.5 text-sm leading-relaxed">
                      <Icon tone={tone} small />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                type="button"
                onClick={() => setExpanded((v) => !v)}
                className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium rounded-md px-2.5 py-1.5 transition-colors hover:bg-[var(--surface-2)] focus-visible:outline-none focus-visible:bg-[var(--surface-2)]"
                style={{ color: expanded ? 'hsl(var(--foreground) / 0.6)' : 'var(--accent-raw)', border: expanded ? '1px solid var(--ink-line)' : '1px solid var(--accent-line)' }}
                aria-expanded={expanded}
              >
                {expanded ? 'Свернуть' : `Показать ещё ${hiddenCount}`}
                <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" style={{ transform: expanded ? 'rotate(180deg)' : 'rotate(0)', transition: 'transform 200ms ease' }}>
                  <polyline points="6 9 12 15 18 9" />
                </svg>
              </button>
            </>
          )}
        </>
      )}
    </div>
  )
}

function Icon({ tone, small }: { tone: Tone; small?: boolean }) {
  const size = small ? 13 : 12
  const style = TONE_STYLES[tone]
  if (tone === 'bad') {
    return (
      <svg className={small ? 'mt-0.5 shrink-0' : ''} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={style.stroke} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
        <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
      </svg>
    )
  }
  return (
    <svg className={small ? 'mt-0.5 shrink-0' : ''} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={style.stroke} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  )
}
