// Home page (URL: /). Just puts the home sections in order; each section lives in components/home.

import Footer from '@/components/layout/Footer'
import HomeHero from '@/components/home/Hero'
import MenuCarousel from '@/components/home/MenuCarousel'
import AboutTeaser from '@/components/home/About'

export default function NambitaCafe() {
  return (
    <div className="relative min-h-screen bg-brand-offwhite overflow-x-hidden">
      <HomeHero />
      <MenuCarousel />
      <AboutTeaser />

      <Footer />
    </div>
  )
}
