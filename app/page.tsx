import Header from '@/components/layout/Header'
import Footer from '@/components/layout/Footer'
import Hero from '@/components/landing/Hero'
import HowItWorks from '@/components/landing/HowItWorks'
import WhatYouGet from '@/components/landing/WhatYouGet'
import Faq from '@/components/landing/Faq'

export default function LandingPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1">
        <Hero />
        <HowItWorks />
        <WhatYouGet />
        <Faq />
      </main>
      <Footer />
    </div>
  )
}
