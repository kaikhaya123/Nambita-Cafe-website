// Small coloured label showing an order's kitchen stage (New / Preparing / Ready / Collected).

import { fulfillmentLabels, type FulfillmentStatus } from '@/lib/orders'

// Same colours as the kitchen board, so a stage looks the same everywhere.
// Collected is bright green (same as the board's "Collected" button) with black text so it stays readable.
export const stageClasses: Record<FulfillmentStatus, string> = {
  new: 'bg-brand-yellow text-black-900',
  preparing: 'bg-black-900 text-white',
  ready: 'bg-brand-green text-white',
  collected: 'bg-green-500 text-black-900',
}

// `large` makes a bigger badge (used at the top of the order details page).
export default function StageBadge({ stage, large = false }: Readonly<{ stage: FulfillmentStatus; large?: boolean }>) {
  const size = large ? 'px-4 py-1.5 text-sm' : 'px-3 py-1 text-xs'
  return (
    <span
      className={`inline-block whitespace-nowrap rounded-full font-bold uppercase tracking-[0.08em] ${size} ${stageClasses[stage]}`}
    >
      {fulfillmentLabels[stage]}
    </span>
  )
}
