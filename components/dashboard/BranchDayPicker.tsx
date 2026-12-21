'use client'

// Top of the daily forms (checklist, stock list): a café icon and page title (top left) and a branch picker (top right).
// The chosen branch is remembered on this device and shared by both forms.
// Staff with a home branch (staff_accounts.branch_id) always get that branch, shown as text instead of a picker.

import { useState } from 'react'
import Image from 'next/image'
import { cafeLocations } from '@/lib/cafe-locations'
import { forgetOldDays, useIsBrowser } from '@/lib/daily-storage'

const BRANCH_KEY = 'nambita-dashboard-branch'

interface Props {
  /** Today's date in South African time, as YYYY-MM-DD. */
  today: string
  /** The saved-form prefix, so week-old copies of this form get tidied away. */
  storagePrefix: string
  /** The form itself, drawn for the chosen branch. */
  children: (branchId: string) => React.ReactNode
  /** Hide the date and branch card; the form then uses the branch last chosen on this device. */
  hideCard?: boolean
  /** The page title, shown next to the café icon at the top left. */
  title?: React.ReactNode
  /** The logged-in person's home branch. When set, the form always uses it and there's no picker. */
  fixedBranchId?: string | null
}

export default function BranchDayPicker(props: Readonly<Props>) {
  // Saved forms live in the browser, so wait until we're in the browser before drawing them.
  const isBrowser = useIsBrowser()
  if (!isBrowser) {
    // In the middle of the page, both across and down.
    return (
      <p className="flex min-h-[60vh] items-center justify-center text-sm font-bold uppercase tracking-[0.08em] text-black-900/80">
        Loading…
      </p>
    )
  }
  return <Picker {...props} />
}

function Picker({ today, storagePrefix, children, hideCard = false, title, fixedBranchId }: Readonly<Props>) {
  const [chosenBranchId, setChosenBranchId] = useState(() => {
    forgetOldDays(storagePrefix, today)
    const saved = window.localStorage.getItem(BRANCH_KEY)
    return cafeLocations.find((location) => location.id === saved)?.id ?? cafeLocations[0].id
  })

  // A home branch wins over whatever was last chosen on this device.
  const fixedBranch = cafeLocations.find((location) => location.id === fixedBranchId)
  const branchId = fixedBranch?.id ?? chosenBranchId

  function changeBranch(id: string) {
    setChosenBranchId(id)
    window.localStorage.setItem(BRANCH_KEY, id)
  }

  if (hideCard) return children(branchId)

  return (
    <div className="space-y-6">
      {/* Top row: café icon and page title on the left, branch picker on the right.
          On phones they stack with the order swapped: branch picker on top, title underneath. */}
      <div className="flex flex-col-reverse gap-4 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-4">
          <Image src="/Icons/cafe.png" alt="" aria-hidden width={512} height={512} className="h-16 w-16 shrink-0 object-contain sm:h-20 sm:w-20" />
          {title && (
            <h1 className="font-oswald text-xl uppercase leading-none tracking-[0.03em] sm:text-2xl">{title}</h1>
          )}
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="daily-branch" className="text-xs font-bold uppercase tracking-[0.08em] text-black-900/80">
            Branch
          </label>
          {fixedBranch ? (
            // Their home branch: shown, but not changeable.
            <p id="daily-branch" className="rounded-lg border border-black-900/50 bg-black-100 px-4 py-2.5 text-base font-bold">
              {fixedBranch.name}
            </p>
          ) : (
          /* The browser's own arrow is hidden (appearance-none) and drawn here instead, with room around it. */
          <div className="relative">
            <select
              id="daily-branch"
              value={branchId}
              onChange={(event) => changeBranch(event.target.value)}
              className="w-full appearance-none rounded-lg border border-black-900/50 bg-white py-2.5 pl-4 pr-12 text-base font-bold outline-none focus:border-black-900 focus:ring-1 focus:ring-black-900"
            >
              {cafeLocations.map((location) => (
                <option key={location.id} value={location.id}>
                  {location.name}
                </option>
              ))}
            </select>
            <svg
              aria-hidden
              viewBox="0 0 24 24"
              className="pointer-events-none absolute right-4 top-1/2 h-5 w-5 -translate-y-1/2"
              fill="none"
              stroke="currentColor"
              strokeWidth={2.5}
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 9l6 6 6-6" />
            </svg>
          </div>
          )}
        </div>
      </div>
      {children(branchId)}
    </div>
  )
}
