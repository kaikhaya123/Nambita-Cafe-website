// THE DAILY CHECKLIST: the opening, during-service and closing duties shown on /dashboard/checklist.
// To add, remove or reword a duty, change it here. Give each new duty its own unique `id`.

export interface ChecklistItem {
  /** Never change an existing id: it's how a ticked box is remembered. */
  id: string
  text: string
  /** Only shown on this day (0 = Sunday … 6 = Saturday), e.g. bin collection on Tuesday. */
  onlyOnDay?: number
}

export interface ChecklistSection {
  id: string
  title: string
  items: ChecklistItem[]
}

export const dailyChecklist: ChecklistSection[] = [
  {
    id: 'opening',
    title: 'Morning opening duties',
    items: [
      { id: 'display', text: 'Wipe the food display and put out clean display items.' },
      { id: 'storefront', text: 'Wipe the Nambita storefront.' },
      { id: 'holders', text: 'Wipe the holders for stirrers, serviettes and straws.' },
      { id: 'sweep', text: 'Sweep the floor and clean the outdoor area.' },
      { id: 'bin', text: 'Empty, wash and wipe the bin. Fit a new black liner.' },
      { id: 'dishcloths', text: 'Wash and thoroughly rinse dishcloths with clean water, then dry them.' },
      { id: 'chip-cloths', text: 'Check that all cloths used for chips are clean and dry.' },
      { id: 'prep', text: 'Prep the wors, onions, potatoes and wings.' },
      { id: 'water-dispenser', text: 'Clean the water dispenser and refill it with fresh water.' },
      { id: 'chill-water', text: 'Put water in the freezer to chill for customers.' },
      { id: 'drinks-display', text: 'Set out 2–3 drinks and water on the champagne display.' },
      { id: 'stock-list', text: 'Update the stock list.' },
      { id: 'float', text: 'Count the cash float and report the amount to the manager.' },
      { id: 'buy-stock', text: 'Purchase items that are low on stock.' },
    ],
  },
  {
    id: 'service',
    title: 'During service',
    items: [
      { id: 'counter', text: 'Wipe the counter every 15 minutes.' },
      { id: 'chips', text: 'Straighten the chips every 15 minutes.' },
      { id: 'fridges', text: 'Clean the fridge, including the mini fridge, regularly.' },
      { id: 'sauces', text: 'Refill sauces as needed.' },
      { id: 'packaging', text: 'Keep the packaging area organised.' },
      { id: 'exposed-items', text: 'Wipe exposed items, including the black containers.' },
    ],
  },
  {
    id: 'closing',
    title: 'Evening closing duties',
    items: [
      { id: 'cash-up', text: 'Cash up.' },
      { id: 'floor', text: 'Clean the floor.' },
      { id: 'empty-dispenser', text: 'Empty the water dispenser.' },
      { id: 'outdoor', text: 'Pack away outdoor items.' },
      { id: 'dishes', text: 'Wash all dishes.' },
      { id: 'wastage', text: 'Store wastage items in their designated places.' },
      {
        id: 'cold-storage',
        text: 'Return frozen items to the freezer and chilled items to the fridge. Close containers with lids.',
      },
      { id: 'soak-cloths', text: 'Soak the dishcloths in soapy water.' },
      { id: 'bin-out', text: 'Tuesday evening only: put out the black bin for rubbish collection.', onlyOnDay: 2 },
    ],
  },
]

/** The duties that apply on a given day of the week (drops "Tuesday only" items on other days). */
export function checklistForDay(day: number): ChecklistSection[] {
  return dailyChecklist.map((section) => ({
    ...section,
    items: section.items.filter((item) => item.onlyOnDay === undefined || item.onlyOnDay === day),
  }))
}

// ── Photos of the clean cafe ────────────────────────────────────────────────────────────────────────
// Staff take photos at the end of these sections. Stored in Supabase (see lib/checklist-photos.ts).

/** The checklist sections that have a photo box. */
export const photoSections = ['opening', 'closing'] as const
export type PhotoSection = (typeof photoSections)[number]

export function isPhotoSection(value: unknown): value is PhotoSection {
  return typeof value === 'string' && (photoSections as readonly string[]).includes(value)
}

/** Most photos per section, per branch, per day. */
export const MAX_PHOTOS_PER_SECTION = 6

/** One photo as the dashboard sees it. `url` is a short-lived private link to the picture. */
export interface ChecklistPhoto {
  id: string
  section: PhotoSection
  url: string
  takenByName: string
  createdAt: string
}
