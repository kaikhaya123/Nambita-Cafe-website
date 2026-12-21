// Stock List page (URL: /dashboard/stock). Open to staff and managers.
// The items are in lib/stock-list.ts; the screen is components/dashboard/stock/StockList.tsx.

import { redirect } from 'next/navigation'
import DashboardShell from '@/components/dashboard/DashboardShell'
import StockList from '@/components/dashboard/stock/StockList'
import { getStaffSession } from '@/lib/staff-auth'

// Today's date in South African time as YYYY-MM-DD ('en-CA' writes dates in that order).
function todayInSouthAfrica() {
  return new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Johannesburg' })
}

export default async function StockPage() {
  const session = await getStaffSession()
  if (!session) redirect('/nambita-staff-access')

  return (
    <DashboardShell role={session.role} staffName={session.name} persistentNav title="Stock List">
      <main className="w-full space-y-6 px-4 py-8 sm:px-6">
        {/* Hidden on every screen size (large screens show the title in the header bar); kept for screen readers. */}
        <h1 className="sr-only">Stock List</h1>
        <StockList today={todayInSouthAfrica()} branchId={session.branchId} />
      </main>
    </DashboardShell>
  )
}
