'use client'

type Props = {
  value: string
  onChange: (v: string) => void
  disabled?: boolean
}

export default function JobDescriptionInput({ value, onChange, disabled }: Props) {
  const count = value.length

  return (
    <div
      className="rounded-2xl p-5 space-y-3"
      style={{ background: 'var(--surface)', border: '1px solid var(--ink-line)' }}
    >
      <div className="flex items-center justify-between">
        <h3 className="text-base font-medium">Вакансия</h3>
        <span
          className="text-xs font-mono text-muted-foreground rounded-full px-2.5 py-0.5"
          style={{ background: 'var(--bg-2)', border: '1px solid var(--ink-line)' }}
        >
          {count} симв.
        </span>
      </div>

      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        placeholder="Вставьте полный текст вакансии — требования, обязанности, стек…"
        className="w-full min-h-[280px] resize-y rounded-xl p-4 text-sm outline-none transition-colors disabled:opacity-50 leading-relaxed"
        style={{
          background: 'hsl(var(--background))',
          border: '1px solid var(--ink-line)',
          color: 'hsl(var(--foreground))',
          fontFamily: 'inherit',
        }}
        onFocus={(e) => e.target.style.borderColor = 'var(--ink-line-strong)'}
        onBlur={(e) => e.target.style.borderColor = 'var(--ink-line)'}
      />

      <p className="text-xs font-mono text-muted-foreground">
        Можно вставить текст вакансии целиком — AI сам выделит требования
      </p>
    </div>
  )
}
