// Helpers for the dashboard's daily forms (checklist, stock list) that are saved in this device's browser.
// Each form is saved under its own key per branch per day; anything older than a week is deleted.

import { useSyncExternalStore } from 'react'

/** How many days of saved forms to keep on the device. */
export const DAYS_TO_KEEP = 7

/** The saved-form key for one branch on one day, e.g. "nambita-stock:2026-12-04:kwamashu". */
export function dailyKey(prefix: string, date: string, branchId: string) {
  return `${prefix}:${date}:${branchId}`
}

/** Reads a saved form, filling in anything missing from `empty`. Returns `empty` if nothing is saved. */
export function readDaily<T extends object>(key: string, empty: T): T {
  try {
    const raw = window.localStorage.getItem(key)
    return raw ? { ...empty, ...(JSON.parse(raw) as Partial<T>) } : empty
  } catch {
    return empty
  }
}

export function saveDaily(key: string, value: object) {
  window.localStorage.setItem(key, JSON.stringify(value))
}

/** Deletes this form's saved days that are more than a week old, so the browser doesn't fill up. */
export function forgetOldDays(prefix: string, today: string) {
  const cutoff = new Date(`${today}T12:00:00Z`)
  cutoff.setUTCDate(cutoff.getUTCDate() - DAYS_TO_KEEP)
  const cutoffDate = cutoff.toISOString().slice(0, 10)
  for (const key of Object.keys(window.localStorage)) {
    const date = key.startsWith(`${prefix}:`) ? key.split(':')[1] : null
    if (date && date < cutoffDate) window.localStorage.removeItem(key)
  }
}

/** The days (YYYY-MM-DD, newest first) that have a saved copy of this form for a branch on this device. */
export function savedDays(prefix: string, branchId: string) {
  return Object.keys(window.localStorage)
    .map((key) => key.split(':'))
    .filter(([keyPrefix, date, keyBranch]) => keyPrefix === prefix && keyBranch === branchId && date)
    .map(([, date]) => date)
    .sort()
    .reverse()
}

/** Day of the week for a YYYY-MM-DD date: 0 = Sunday … 6 = Saturday. */
export function dayOfWeek(date: string) {
  return new Date(`${date}T12:00:00Z`).getUTCDay()
}

/** "Friday 4 December 2026" for a YYYY-MM-DD date. */
export function formatLongDate(date: string) {
  return new Date(`${date}T12:00:00Z`).toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  })
}

// true in the browser, false while the page is first built on the server (which has no localStorage).
const noSubscribe = () => () => {}
export function useIsBrowser() {
  return useSyncExternalStore(noSubscribe, () => true, () => false)
}
