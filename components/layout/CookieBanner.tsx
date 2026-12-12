'use client'

// Asks visitors whether Google Analytics may set cookies. Shown on public pages until they choose.
// The choice is kept by lib/analytics-consent.ts.

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { isPrivatePath, MEASUREMENT_ID, setAnalyticsConsent, useAnalyticsConsent } from '@/lib/analytics-consent'

export default function CookieBanner() {
  const pathname = usePathname()
  const consent = useAnalyticsConsent()

  // Nothing to ask when analytics is off, on staff pages, or once they've chosen.
  if (!MEASUREMENT_ID || isPrivatePath(pathname) || consent !== 'undecided') return null

  return (
    // A slim full-width strip, so it doesn't cover the hero title.
    // Below `lg` the yellow "Order Now" bar (Navbar.tsx) is fixed to the bottom, so this sits just above it.
    // A <section> with an aria-label is a named "region" that screen readers can jump to.
    <section
      aria-label="Cookie choice"
      className="fixed inset-x-0 bottom-[calc(80px+env(safe-area-inset-bottom))] z-[100] px-2 sm:bottom-[calc(96px+env(safe-area-inset-bottom))] lg:bottom-0 lg:px-0"
    >
      <div className="flex w-full items-center gap-3 rounded-xl bg-black-900/95 px-3 py-2 text-white shadow-lg backdrop-blur lg:rounded-none lg:px-6">
        <p className="min-w-0 flex-1 text-xs leading-snug sm:text-sm">
          Can we use analytics cookies to see which pages you enjoy? No ads, ever.{' '}
          <Link href="/privacy#cookies" className="underline underline-offset-2">
            Privacy Policy
          </Link>
        </p>
        <div className="flex shrink-0 gap-2">
          <button
            type="button"
            onClick={() => setAnalyticsConsent('granted')}
            className="btn h-8 bg-brand-yellow px-3 text-sm text-black-900 sm:px-4"
          >
            Accept
          </button>
          <button
            type="button"
            onClick={() => setAnalyticsConsent('denied')}
            className="btn h-8 border border-white px-3 text-sm text-white sm:px-4"
          >
            No Thanks
          </button>
        </div>
      </div>
    </section>
  )
}
