import Link from 'next/link'

type Props = {
  containerClass?: string
}

export default function Footer({ containerClass = 'max-w-6xl' }: Props) {
  return (
    <footer
      className="px-5 sm:px-6 py-7"
      style={{ borderTop: '1px solid var(--ink-line)' }}
    >
      <div className={`container mx-auto ${containerClass} flex flex-col sm:flex-row items-center justify-between gap-3 text-xs`} style={{ color: 'hsl(var(--foreground) / 0.55)' }}>
        <div className="flex items-center gap-2">
          <Link href="/" className="flex items-center gap-2 font-medium" style={{ color: 'hsl(var(--foreground))' }}>
            <div
              className="w-5 h-5 rounded-[5px] flex items-center justify-center text-[10px] font-bold"
              style={{ background: 'hsl(var(--foreground))', color: 'hsl(var(--background))' }}
            >
              A
            </div>
            AI Resume Checker
          </Link>
          <span>© {new Date().getFullYear()}</span>
        </div>
        <div className="flex items-center gap-5">
          <Link href="/offer" className="transition-colors hover:text-foreground">Оферта</Link>
          <Link href="/privacy" className="transition-colors hover:text-foreground">Политика</Link>
          <a href="mailto:support@example.ru" className="transition-colors hover:text-foreground">support@</a>
        </div>
      </div>
    </footer>
  )
}
