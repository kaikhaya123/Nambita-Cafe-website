'use client'

// The daily operations checklist on /dashboard/checklist: tick off duties, write notes and initials,
// and add photos of the clean cafe at opening and closing.
// Ticks are saved in this device's browser (one checklist per branch per day), so a refresh keeps them.
// Photos are saved in Supabase (see lib/use-checklist-photos.ts), so they can be seen on any device.

import { useState } from 'react'
import BranchDayPicker from '@/components/dashboard/BranchDayPicker'
import ChecklistPhotoBox from '@/components/dashboard/checklist/ChecklistPhotoBox'
import { checklistForDay, isPhotoSection } from '@/lib/daily-checklist'
import { useChecklistPhotos } from '@/lib/use-checklist-photos'
import { dailyKey, dayOfWeek, readDaily, saveDaily } from '@/lib/daily-storage'

const STORAGE_PREFIX = 'nambita-checklist'

interface SavedChecklist {
  staffOnDuty: string
  done: string[]
  notes: string
  staffInitials: string
  managerInitials: string
}

interface Props {
  /** Today's date in South African time, as YYYY-MM-DD. */
  today: string
  staffName: string
}

export default function DailyChecklist({ today, staffName }: Readonly<Props>) {
  return (
    <BranchDayPicker
      today={today}
      storagePrefix={STORAGE_PREFIX}
      // Two lines: "Daily Checklist" with "Operations" underneath.
      title={
        <>
          Daily Checklist
          <br />
          Operations
        </>
      }
    >
      {(branchId) => {
        const storeKey = dailyKey(STORAGE_PREFIX, today, branchId)
        // The key makes React start a fresh checklist whenever the branch (or day) changes.
        return <ChecklistDay key={storeKey} storeKey={storeKey} today={today} staffName={staffName} branchId={branchId} />
      }}
    </BranchDayPicker>
  )
}

function ChecklistDay({ storeKey, today, staffName, branchId }: Readonly<Props & { storeKey: string; branchId: string }>) {
  const [saved, setSaved] = useState(() =>
    readDaily<SavedChecklist>(storeKey, { staffOnDuty: staffName, done: [], notes: '', staffInitials: '', managerInitials: '' })
  )
  const sections = checklistForDay(dayOfWeek(today))
  // The clean-cafe photos are saved in Supabase, so everyone sees the same photos on any device.
  const photoState = useChecklistPhotos(branchId, today)

  function update(patch: Partial<SavedChecklist>) {
    const next = { ...saved, ...patch }
    setSaved(next)
    saveDaily(storeKey, next)
  }

  function toggle(itemId: string) {
    const done = saved.done.includes(itemId) ? saved.done.filter((id) => id !== itemId) : [...saved.done, itemId]
    update({ done })
  }

  const allIds = sections.flatMap((section) => section.items.map((item) => item.id))
  const doneCount = allIds.filter((id) => saved.done.includes(id)).length
  const percent = Math.round((doneCount / allIds.length) * 100)

  const inputClass =
    'mt-1 w-full rounded-lg border border-black-900/50 bg-white px-4 py-3 text-base outline-none focus:border-black-900 focus:ring-1 focus:ring-black-900'

  return (
    <div className="space-y-6">
      <div className="border border-black-900/20 bg-white p-5 sm:p-6">
        <label htmlFor="checklist-staff" className="text-xs font-bold uppercase tracking-[0.08em] text-black-900/80">
          Staff on duty
        </label>
        <input
          id="checklist-staff"
          value={saved.staffOnDuty}
          onChange={(event) => update({ staffOnDuty: event.target.value })}
          maxLength={200}
          className={inputClass}
        />

        <div className="mt-5 flex items-center justify-between text-sm font-bold">
          <span>Progress</span>
          <span>
            {doneCount} of {allIds.length} done
          </span>
        </div>
        <div
          className="relative mt-2 h-10 overflow-hidden rounded-full bg-black-200"
          role="progressbar"
          aria-valuenow={percent}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Checklist progress"
        >
          <div className="h-full rounded-full bg-brand-green transition-all" style={{ width: `${percent}%` }} />
          {/* The percentage, in black, in the middle of the bar. */}
          <span className="absolute inset-0 flex items-center justify-center text-base font-bold text-black-900">
            {percent}%
          </span>
        </div>
      </div>

      {/* The three duty sections sit side by side on big screens; each stretches to the same height. */}
      <div className="grid gap-6 lg:grid-cols-3">
        {sections.map((section) => {
          const sectionDone = section.items.filter((item) => saved.done.includes(item.id)).length
          return (
            <section key={section.id} className="flex flex-col overflow-hidden border border-black-900/20 bg-white">
              <div className="flex items-center justify-between gap-3 bg-black-900 px-5 py-3 text-white">
                <h2 className="font-teko text-2xl uppercase leading-none tracking-[0.04em]">{section.title}</h2>
                <span className="text-xs font-bold">
                  {sectionDone}/{section.items.length}
                </span>
              </div>
              <ul className="flex-1 divide-y divide-black-900/10">
                {section.items.map((item) => {
                  const isDone = saved.done.includes(item.id)
                  return (
                    <li key={item.id}>
                      <label className="flex cursor-pointer items-start gap-4 px-5 py-4 hover:bg-brand-cream/60">
                        <input
                          type="checkbox"
                          checked={isDone}
                          onChange={() => toggle(item.id)}
                          className="mt-0.5 h-6 w-6 shrink-0 cursor-pointer accent-brand-green"
                        />
                        <span className={isDone ? 'text-black-900/60 line-through' : ''}>{item.text}</span>
                      </label>
                    </li>
                  )
                })}
              </ul>
              {/* Opening and closing end with photos of the clean cafe. */}
              {isPhotoSection(section.id) && (
                <ChecklistPhotoBox
                  section={section.id}
                  photos={photoState.photos.filter((photo) => photo.section === section.id)}
                  isLoaded={photoState.isLoaded}
                  loadError={photoState.loadError}
                  isUploading={photoState.uploading === section.id}
                  isBusy={photoState.uploading !== null && photoState.uploading !== section.id}
                  addPhoto={photoState.addPhoto}
                  deletePhoto={photoState.deletePhoto}
                />
              )}
            </section>
          )
        })}
      </div>

      <div className="space-y-4 rounded-2xl border border-black-900/20 bg-white p-5 sm:p-6">
        <div>
          <label htmlFor="checklist-notes" className="text-xs font-bold uppercase tracking-[0.08em] text-black-900/80">
            Notes / stock shortages
          </label>
          <textarea
            id="checklist-notes"
            value={saved.notes}
            onChange={(event) => update({ notes: event.target.value })}
            rows={4}
            maxLength={2000}
            className={inputClass}
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="checklist-staff-initials" className="text-xs font-bold uppercase tracking-[0.08em] text-black-900/80">
              Staff initials
            </label>
            <input
              id="checklist-staff-initials"
              value={saved.staffInitials}
              onChange={(event) => update({ staffInitials: event.target.value })}
              maxLength={10}
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="checklist-manager-initials" className="text-xs font-bold uppercase tracking-[0.08em] text-black-900/80">
              Manager initials
            </label>
            <input
              id="checklist-manager-initials"
              value={saved.managerInitials}
              onChange={(event) => update({ managerInitials: event.target.value })}
              maxLength={10}
              className={inputClass}
            />
          </div>
        </div>
        <p className="text-xs text-black-900/80">Saved automatically on this device. A new checklist starts each day.</p>
      </div>
    </div>
  )
}
