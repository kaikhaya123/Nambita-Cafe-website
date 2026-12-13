// Order History page body: search box, the list of paid orders (newest first) and Newer/Older page links.
// One table row per order; tap the order number (or "Open") to see that order's details page.

import Link from 'next/link'
import { stageClasses } from '@/components/dashboard/history/StageBadge'
import { formatDateTime, formatRand } from '@/lib/format'
import { fulfillmentLabels, ticketNumber } from '@/lib/orders'
import { HISTORY_PAGE_SIZE, type OrderHistoryRow } from '@/lib/order-history'

function pageHref(search: string, page: number) {
  const params = new URLSearchParams()
  if (search) params.set('q', search)
  if (page > 1) params.set('page', String(page))
  const query = params.toString()
  return `/dashboard/history${query ? `?${query}` : ''}`
}

// "1× 6 WINGS + FRIES, 2× ICED COFFEE"
function itemsSummary(row: OrderHistoryRow) {
  return row.items.map((line) => `${line.quantity}× ${line.item.name.trim()}`).join(', ')
}

export default function OrderHistoryList({
  rows,
  total,
  page,
  search,
}: Readonly<{ rows: OrderHistoryRow[]; total: number; page: number; search: string }>) {
  const first = total === 0 ? 0 : (page - 1) * HISTORY_PAGE_SIZE + 1
  const last = Math.min(page * HISTORY_PAGE_SIZE, total)
  const hasOlder = last < total

  return (
    <div className="space-y-5">
      {/* A plain form: submitting it reloads the page with ?q=..., so it works without extra JavaScript. */}
      <form action="/dashboard/history" className="flex w-full max-w-2xl gap-2">
        <label htmlFor="history-search" className="sr-only">
          Search orders
        </label>
        <input
          id="history-search"
          name="q"
          type="search"
          defaultValue={search}
          placeholder="Order No. (e.g. 005) or customer name"
          className="min-w-0 flex-1 rounded-full border border-black-900/50 bg-white px-5 py-3 text-sm outline-none focus:border-black-900 focus:ring-1 focus:ring-black-900"
        />
        <button
          type="submit"
          className="shrink-0 rounded-full bg-black-900 px-5 py-3 text-xs font-bold uppercase tracking-[0.08em] text-white"
        >
          Search
        </button>
      </form>

      <div className="flex items-center justify-between text-xs text-black-900/80">
        <p>{total === 0 ? 'No orders found' : `Showing ${first}–${last} of ${total} paid orders`}</p>
        {search && (
          <Link href="/dashboard/history" className="font-bold text-black-900 underline underline-offset-2">
            Clear search
          </Link>
        )}
      </div>

      {/* The orders as one table: one row per order, one column per piece of information.
          Tap the order number (or "Open") to see the order's details. On phones the table scrolls sideways. */}
      {rows.length > 0 && (
        <div className="overflow-x-auto border border-black-900/60 bg-white">
          <table className="w-full min-w-[56rem] border-collapse text-left text-sm">
            <thead>
              <tr className="divide-x divide-black-900/60 border-b-2 border-black-900/60 text-sm font-bold uppercase tracking-[0.04em]">
                {/* Each heading has its own solid colour, with black or white text so it stays readable. */}
                <th scope="col" className="bg-black-900 px-4 py-3 text-white">
                  Order No.
                </th>
                <th scope="col" className="bg-brand-yellow px-4 py-3 text-black-900">
                  Customer
                </th>
                <th scope="col" className="bg-brand-green px-4 py-3 text-white">
                  Items
                </th>
                <th scope="col" className="bg-brand-caramel px-4 py-3 text-right text-black-900">
                  Total
                </th>
                <th scope="col" className="bg-green-500 px-4 py-3 text-black-900">
                  Placed
                </th>
                <th scope="col" className="bg-brand-cream px-4 py-3 text-black-900">
                  Branch
                </th>
                <th scope="col" className="bg-black-500 px-4 py-3 text-center text-white">
                  Stage
                </th>
                <th scope="col" className="bg-black-900 px-4 py-3 text-center text-white">
                  <span className="sr-only">Details</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row, index) => {
                const href = `/dashboard/history/${row.order_number}`
                return (
                  // Striped rows, like the Stock table: every other row is cream.
                  <tr
                    key={row.order_number}
                    className={`divide-x divide-black-900/60 border-t border-black-900/60 ${index % 2 === 1 ? 'bg-brand-cream' : 'bg-white'}`}
                  >
                    <th scope="row" className="whitespace-nowrap px-4 py-3">
                      <Link href={href} className="font-oswald text-xl font-medium uppercase leading-none tracking-[0.04em] hover:underline">
                        {ticketNumber(row.order_number)}
                      </Link>
                    </th>
                    <td className="px-4 py-3 font-bold">
                      {row.customer_first_name} {row.customer_last_name}
                    </td>
                    <td className="px-4 py-3">{itemsSummary(row)}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-right font-bold">{formatRand(Number(row.total))}</td>
                    <td className="whitespace-nowrap px-4 py-3">{formatDateTime(row.created_at)}</td>
                    <td className="whitespace-nowrap px-4 py-3">{row.pickup_location_name.replace('Nambita Cafe ', '')}</td>
                    {/* The stage fills its whole cell with the stage colour (same colours as the kitchen board). */}
                    <td
                      className={`whitespace-nowrap px-4 py-3 text-center text-xs font-bold uppercase tracking-[0.08em] ${stageClasses[row.fulfillment_status]}`}
                    >
                      {fulfillmentLabels[row.fulfillment_status]}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <Link
                        href={href}
                        aria-label={`Open Order No. ${ticketNumber(row.order_number)}`}
                        className="group inline-flex items-center gap-2 whitespace-nowrap text-xs font-bold uppercase tracking-[0.08em]"
                      >
                        Open
                        {/* Arrow in a black circle; it nudges right when the row's link is hovered. */}
                        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-black-900 text-white">
                          <svg
                            aria-hidden
                            viewBox="0 0 24 24"
                            className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth={2.5}
                          >
                            <path strokeLinecap="round" strokeLinejoin="round" d="M5 12h14M13 6l6 6-6 6" />
                          </svg>
                        </span>
                      </Link>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      {(page > 1 || hasOlder) && (
        <nav aria-label="Pages" className="flex justify-between">
          {page > 1 ? (
            <Link href={pageHref(search, page - 1)} className="rounded-full border border-black-900/60 px-5 py-2 text-xs font-bold uppercase tracking-[0.08em] hover:border-black-900">
              ← Newer
            </Link>
          ) : (
            <span />
          )}
          {hasOlder && (
            <Link href={pageHref(search, page + 1)} className="rounded-full border border-black-900/60 px-5 py-2 text-xs font-bold uppercase tracking-[0.08em] hover:border-black-900">
              Older →
            </Link>
          )}
        </nav>
      )}
    </div>
  )
}
