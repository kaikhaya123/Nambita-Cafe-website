'use client'

// The one button on the order details page that moves an order to its next kitchen stage
// (Start Preparing → Mark Ready → Collected), then goes back to the kitchen board.
// Moving it to Ready emails the customer (done by PATCH /api/staff/orders/<number>).

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { nextFulfillmentStep, type FulfillmentStatus } from '@/lib/orders'

export default function NextStageButton({ orderNumber, stage }: Readonly<{ orderNumber: string; stage: FulfillmentStatus }>) {
  const router = useRouter()
  const [isBusy, setIsBusy] = useState(false)
  const [error, setError] = useState('')
  const step = nextFulfillmentStep[stage]
  if (!step) return null

  async function moveOn() {
    if (!step) return
    setIsBusy(true)
    setError('')
    try {
      const response = await fetch(`/api/staff/orders/${encodeURIComponent(orderNumber)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: step.next }),
      })
      if (response.status === 401) {
        router.replace('/nambita-staff-access')
        return
      }
      if (!response.ok) throw new Error('Update failed')
      router.push('/dashboard')
    } catch {
      setError('Could not update the order. Check the connection and try again.')
      setIsBusy(false)
    }
  }

  return (
    <div>
      <button
        type="button"
        onClick={moveOn}
        disabled={isBusy}
        className="w-full rounded-full bg-black-900 px-6 py-4 text-sm font-bold uppercase tracking-[0.08em] text-white transition-transform active:scale-[0.98] disabled:opacity-40 sm:w-auto"
      >
        {isBusy ? 'Saving…' : step.action}
      </button>
      {error && (
        <p role="alert" className="mt-2 text-sm font-bold text-red-700">
          {error}
        </p>
      )}
    </div>
  )
}
