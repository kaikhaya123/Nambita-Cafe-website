// Daily Checklist page (URL: /dashboard/checklist). Open to staff and managers.
// The duties are in lib/daily-checklist.ts; the screen is components/dashboard/checklist/DailyChecklist.tsx.

import { redirect } from 'next/navigation'
import DashboardShell from '@/components/dashboard/DashboardShell'
import DailyChecklist from '@/components/dashboard/checklist/DailyChecklist'
import { getStaffSession } from '@/lib/staff-auth'

// Today's date in South African time as YYYY-MM-DD ('en-CA' writes dates in that order).
function todayInSouthAfrica() {
  return new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Johannesburg' })
}

export default async function ChecklistPage() {
  const session = await getStaffSession()
  if (!session) redirect('/nambita-staff-access')

  return (
    <DashboardShell role={session.role} staffName={session.name} persistentNav title="Daily Checklist">
      <main className="w-full space-y-6 px-4 py-8 sm:px-6">
        <DailyChecklist today={todayInSouthAfrica()} staffName={session.name} homeBranchId={session.branchId} />
      </main>
    </DashboardShell>
  )
}
