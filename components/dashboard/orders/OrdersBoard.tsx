'use client'

// The kitchen orders board: three columns (New, Preparing, Ready for Collection).
// Checks for new orders every 5 seconds, marks newly arrived ones with a "New" badge and plays a sound.
// Each order shows only its number: tapping it opens the order's details page, where staff see everything
// else and move it to the next stage. If the board can't reach the server, a red bar warns that the orders shown may be out of date.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import Image from 'next/image'
import Link from 'next/link'
import DashboardShell from '@/components/dashboard/DashboardShell'
import { formatTime } from '@/lib/format'
import { playNewOrderSound, unlockSound } from '@/lib/new-order-sound'
import { ticketNumber, type FulfillmentStatus, type StaffOrder } from '@/lib/orders'
import type { StaffRole } from '@/lib/staff-auth'

const POLL_INTERVAL_MS = 5000
// Show the connection warning after this many failed checks in a row (2 × 5 s = 10 seconds),
// so one slow answer doesn't make the warning flash on and off.
const FAILED_CHECKS_BEFORE_WARNING = 2

interface Props {
  role: StaffRole
  staffName: string
}

const columns: {
  status: Exclude<FulfillmentStatus, 'collected'>
  title: string
  emptyIcon: string
}[] = [
  { status: 'new', title: 'New Orders', emptyIcon: '/Icons/order.png' },
  { status: 'preparing', title: 'Preparing', emptyIcon: '/Icons/tool.png' },
  { status: 'ready', title: 'Ready for Collection', emptyIcon: '/Icons/paper-bag.png' },
]

export default function OrdersBoard({ role, staffName }: Readonly<Props>) {
  const router = useRouter()
  const [orders, setOrders] = useState<StaffOrder[]>([])
  const [isLoaded, setIsLoaded] = useState(false)
  const [freshOrders, setFreshOrders] = useState<Set<string>>(new Set())
  // Connection: true while the board can't reach the server, plus when it last loaded orders.
  const [isConnectionLost, setIsConnectionLost] = useState(false)
  const [lastUpdatedAt, setLastUpdatedAt] = useState<number | null>(null)
  const [soundOn, setSoundOn] = useState(false)

  const seenOrders = useRef<Set<string> | null>(null)
  const failedChecks = useRef(0)

  const fetchOrders = useCallback(async () => {
    try {
      const response = await fetch('/api/staff/orders', { cache: 'no-store' })
      if (response.status === 401) {
        router.replace('/nambita-staff-access')
        return
      }
      if (!response.ok) throw new Error('Could not load orders.')
      const data = (await response.json()) as { orders: StaffOrder[] }

      const incomingNew = data.orders.filter((o) => o.fulfillment_status === 'new').map((o) => o.order_number)
      if (seenOrders.current) {
        const arrivals = incomingNew.filter((id) => !seenOrders.current!.has(id))
        if (arrivals.length > 0) {
          setFreshOrders((prev) => new Set([...prev, ...arrivals]))
          playNewOrderSound()
        }
      } else {
        seenOrders.current = new Set()
      }
      data.orders.forEach((o) => seenOrders.current!.add(o.order_number))

      setOrders(data.orders)
      failedChecks.current = 0
      setIsConnectionLost(false)
      setLastUpdatedAt(Date.now())
    } catch {
      // Keep showing the last orders we have; the next poll will retry.
      failedChecks.current += 1
      if (failedChecks.current >= FAILED_CHECKS_BEFORE_WARNING) setIsConnectionLost(true)
    } finally {
      setIsLoaded(true)
    }
  }, [router])

  useEffect(() => {
    fetchOrders()
    const poll = window.setInterval(fetchOrders, POLL_INTERVAL_MS)
    const onVisible = () => {
      if (document.visibilityState === 'visible') fetchOrders()
    }
    // The device itself says it has lost its internet connection: warn straight away.
    const onOffline = () => setIsConnectionLost(true)
    document.addEventListener('visibilitychange', onVisible)
    window.addEventListener('offline', onOffline)
    window.addEventListener('online', fetchOrders)
    return () => {
      window.clearInterval(poll)
      document.removeEventListener('visibilitychange', onVisible)
      window.removeEventListener('offline', onOffline)
      window.removeEventListener('online', fetchOrders)
    }
  }, [fetchOrders])

  // Sound: browsers only allow it after a tap. If the staff member just tapped "Log in", it's
  // already allowed; otherwise the first tap anywhere on the board switches it on.
  useEffect(() => {
    const turnOnSound = async () => {
      const on = await unlockSound()
      setSoundOn(on)
      if (on) document.removeEventListener('pointerdown', turnOnSound)
    }
    turnOnSound()
    document.addEventListener('pointerdown', turnOnSound)
    return () => document.removeEventListener('pointerdown', turnOnSound)
  }, [])

  const byStatus = useMemo(() => {
    const groups: Record<FulfillmentStatus, StaffOrder[]> = { new: [], preparing: [], ready: [], collected: [] }
    orders.forEach((o) => groups[o.fulfillment_status]?.push(o))
    return groups
  }, [orders])

  return (
    <DashboardShell role={role} staffName={staffName}>
      <h1 className="sr-only">Orders board</h1>

      {isConnectionLost && (
        <p role="alert" className="bg-red-700 px-4 py-3 text-center text-sm font-bold text-white">
          No connection: new orders may be missing.
          {lastUpdatedAt !== null && ` Last updated ${formatTime(lastUpdatedAt)}.`} Retrying…
        </p>
      )}
      {!soundOn && (
        <button
          type="button"
          onClick={() => unlockSound().then(setSoundOn)}
          className="bg-black-900 px-4 py-2 text-center text-xs font-bold uppercase tracking-[0.08em] text-brand-yellow underline underline-offset-4"
        >
          Tap here to turn on the new-order sound
        </button>
      )}

      {/* Three columns side by side on every screen, like on a computer. On phones each column is narrow,
          so the titles, text, padding and buttons are smaller there (the sm: sizes are for tablets and up). */}
      <main className="grid flex-1 grid-cols-3">
        {columns.map((column) => {
          const columnOrders = byStatus[column.status]
          // Preparing is fully black; New Orders and Ready for Collection are fully Nambita yellow.
          const isDark = column.status === 'preparing'
          return (
            <section
              key={column.status}
              aria-labelledby={`col-${column.status}`}
              className={`flex min-w-0 flex-col ${isDark ? 'bg-black-900 text-white' : 'bg-brand-yellow text-black-900'}`}
            >
              <div
                className={`flex min-h-12 items-center justify-center px-1.5 py-2 sm:h-16 sm:px-4 ${
                  isDark ? 'bg-black-900 text-white' : 'bg-brand-yellow text-black-900'
                }`}
              >
                <h2
                  id={`col-${column.status}`}
                  className="mr-[-0.06em] text-center font-oswald text-sm uppercase leading-tight tracking-[0.04em] sm:truncate sm:text-xl sm:leading-none sm:tracking-[0.06em] xl:text-2xl"
                >
                  {column.title}
                </h2>
              </div>

              <div className="flex flex-1 flex-col p-2 sm:p-6">
                {!isLoaded && (
                  <p
                    className={`flex min-h-40 flex-1 items-center justify-center p-2 text-center text-xs sm:p-6 sm:text-sm ${
                      isDark ? 'text-white/80' : 'text-black-900/80'
                    }`}
                  >
                    Loading orders…
                  </p>
                )}
                {isLoaded && columnOrders.length === 0 && (
                  <div className="flex min-h-40 flex-1 flex-col items-center justify-center gap-2 p-2 text-center sm:min-h-56 sm:gap-4 sm:p-6">
                    <Image
                      src={column.emptyIcon}
                      alt=""
                      width={512}
                      height={512}
                      className={`h-12 w-12 object-contain sm:h-24 sm:w-24 lg:h-28 lg:w-28 xl:h-32 xl:w-32 ${
                        isDark ? 'opacity-40 invert' : 'opacity-25'
                      }`}
                    />
                    <p className={`text-xs sm:text-base ${isDark ? 'text-white/80' : 'text-black-900/80'}`}>No orders here</p>
                  </div>
                )}
                {columnOrders.map((order) => (
                  <OrderCard
                    key={order.order_number}
                    order={order}
                    isDark={isDark}
                    isFresh={freshOrders.has(order.order_number)}
                  />
                ))}
              </div>
            </section>
          )
        })}
      </main>
    </DashboardShell>
  )
}

// Colours for an order sitting directly on a yellow column (light) or the black Preparing column (dark).
const cardTheme = {
  light: {
    divider: 'border-black-900/30',
    newBadge: 'bg-black-900 text-brand-yellow',
  },
  dark: {
    divider: 'border-white/30',
    newBadge: 'bg-brand-yellow text-black-900',
  },
}

// One order, drawn straight onto the column (no box around it): just "Order No. 005 ›".
// Tap it for everything else (customer, items, note, times) and the button that moves it to the
// next stage, on its details page. A thin line separates it from the next order.
function OrderCard({ order, isDark, isFresh }: Readonly<{ order: StaffOrder; isDark: boolean; isFresh: boolean }>) {
  const theme = isDark ? cardTheme.dark : cardTheme.light
  const ticket = ticketNumber(order.order_number)

  return (
    <article className={`flex flex-wrap items-center justify-center gap-2 border-b py-3 first:pt-0 sm:py-5 last:border-b-0 last:pb-0 ${theme.divider}`}>
      <Link
        href={`/dashboard/history/${order.order_number}`}
        className="flex items-center gap-1 font-oswald text-base uppercase leading-none tracking-[0.04em] underline-offset-4 hover:underline sm:text-3xl"
        title="See order details"
      >
        Order No. {ticket}
        {/* Arrow: shows on a touch screen (no hover) that the number opens the details. */}
        <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4 sm:h-6 sm:w-6" aria-hidden="true">
          <path d="M9 6l6 6-6 6" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </Link>
      {isFresh && (
        <span className={`rounded px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.1em] ${theme.newBadge}`}>New</span>
      )}
    </article>
  )
}
