export default function CoverLetterSkeleton() {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-4">
        <p className="text-sm flex items-center gap-2" style={{ color: 'hsl(var(--foreground) / 0.6)' }}>
          <span
            className="w-1.5 h-1.5 rounded-full"
            style={{ background: 'var(--accent-raw)', animation: 'ring-pulse 1.4s ease-in-out infinite' }}
          />
          Готовим письмо…
        </p>
        <div
          className="rounded-md px-3 py-1.5 text-xs font-medium opacity-50 cursor-not-allowed select-none"
          style={{ background: 'var(--surface)', color: 'hsl(var(--foreground) / 0.45)', border: '1px solid var(--ink-line)' }}
        >
          Скопировать
        </div>
      </div>

      <div
        className="rounded-lg p-5 space-y-3"
        style={{ background: 'var(--card)', border: '1px solid var(--ink-line)' }}
      >
        {/* Greeting */}
        <div className="skel-shimmer h-3 rounded" style={{ width: '32%' }} />

        {/* Paragraph 1 — opener, 3 lines */}
        <div className="space-y-2 pt-2">
          <div className="skel-shimmer h-2.5 rounded" style={{ width: '96%' }} />
          <div className="skel-shimmer h-2.5 rounded" style={{ width: '92%' }} />
          <div className="skel-shimmer h-2.5 rounded" style={{ width: '76%' }} />
        </div>

        {/* Paragraph 2 — body, 4 lines */}
        <div className="space-y-2 pt-3">
          <div className="skel-shimmer h-2.5 rounded" style={{ width: '94%' }} />
          <div className="skel-shimmer h-2.5 rounded" style={{ width: '98%' }} />
          <div className="skel-shimmer h-2.5 rounded" style={{ width: '90%' }} />
          <div className="skel-shimmer h-2.5 rounded" style={{ width: '64%' }} />
        </div>

        {/* Paragraph 3 — closing, 2 lines */}
        <div className="space-y-2 pt-3">
          <div className="skel-shimmer h-2.5 rounded" style={{ width: '88%' }} />
          <div className="skel-shimmer h-2.5 rounded" style={{ width: '52%' }} />
        </div>

        {/* Sign-off */}
        <div className="space-y-2 pt-4">
          <div className="skel-shimmer h-2.5 rounded" style={{ width: '24%' }} />
          <div className="skel-shimmer h-3 rounded" style={{ width: '28%' }} />
        </div>
      </div>
    </div>
  )
}
