import type { Metadata } from 'next'
import { Inter, Onest } from 'next/font/google'
import './globals.css'

const inter = Inter({
  subsets: ['latin', 'cyrillic'],
  variable: '--font-sans',
  display: 'swap',
})

const onest = Onest({
  subsets: ['latin', 'cyrillic'],
  variable: '--font-display',
  display: 'swap',
  weight: ['500', '600', '700', '800'],
})

export const metadata: Metadata = {
  title: 'AI Resume — адаптация резюме под вакансию',
  description: 'Загрузите резюме и вставьте вакансию — AI перепишет резюме под требования работодателя за секунды.',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru">
      <body className={`${inter.variable} ${onest.variable} font-sans`}>{children}</body>
    </html>
  )
}
