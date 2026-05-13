import Header from '@/components/layout/Header'
import Footer from '@/components/layout/Footer'

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <Header containerClass="max-w-4xl" />
      <main className="flex-1 container mx-auto max-w-4xl px-5 sm:px-6 py-8">
        {children}
      </main>
      <Footer containerClass="max-w-4xl" />
    </div>
  )
}
