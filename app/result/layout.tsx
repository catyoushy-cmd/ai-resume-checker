import Header from '@/components/layout/Header'
import Footer from '@/components/layout/Footer'

export default function ResultLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <Header containerClass="max-w-5xl" />
      <main className="flex-1">
        {children}
      </main>
      <Footer containerClass="max-w-5xl" />
    </div>
  )
}
