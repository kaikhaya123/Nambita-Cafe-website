'use client'

// The daily stock table on /dashboard/stock. Per item: the quantity in stock (typed by staff), a coloured
// block when it's low or out of stock, when it was last updated, and a 🗑 button to clear today's entry.
// Saved in this device's browser (one stock list per branch per day), so a refresh keeps it.

import { useState } from 'react'
import BranchDayPicker from '@/components/dashboard/BranchDayPicker'
import { cafeLocationsById } from '@/lib/cafe-locations'
import { downloadCsv } from '@/lib/csv-download'
import { DAYS_TO_KEEP, dailyKey, formatLongDate, readDaily, saveDaily, savedDays } from '@/lib/daily-storage'
import { LOW_STOCK_AT, fullGroupTitle, stockList, type StockGroup } from '@/lib/stock-list'

const STORAGE_PREFIX = 'nambita-stock'

// Items added with the "Add stock item" form. Kept on this device for every day (not just today) and shown
// in their own group at the bottom of the table. To add an item for every device, put it in lib/stock-list.ts.
const ADDED_ITEMS_KEY = 'nambita-stock-added-items'
const ADDED_GROUP_ID = 'added'

function readAddedItems(): StockGroup['items'] {
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(ADDED_ITEMS_KEY) ?? '[]')
    if (!Array.isArray(parsed)) return []
    // Keep only proper { id, name } entries, in case the saved copy got damaged.
    return parsed.filter(
      (item): item is { id: string; name: string } => typeof item?.id === 'string' && typeof item?.name === 'string'
    )
  } catch {
    return []
  }
}

/** The stock list's groups, plus an "Added items" group when items have been added on this device. */
function groupsWith(addedItems: StockGroup['items']): StockGroup[] {
  return addedItems.length > 0 ? [...stockList, { id: ADDED_GROUP_ID, title: 'Added items', items: addedItems }] : stockList
}

/** Everything saved for one item today. */
interface ItemStock {
  /** How many are in stock, kept as typed so a cleared box stays empty. */
  quantity: string
  /** When this item was last changed (ISO time), or null if not touched today. */
  updatedAt: string | null
}

const emptyItem: ItemStock = { quantity: '', updatedAt: null }

interface SavedStock {
  /** Per item, keyed "groupId/itemId" (the same item can be in two groups, e.g. Salt). */
  items: Record<string, ItemStock>
  notes: string
  /** Lists saved by older versions of this page, read so nothing typed earlier today is lost. */
  counts?: Record<string, { start: string; restocked: string; used: string }>
  quantities?: Record<string, string>
}

/** A typed box as a number (empty or not-a-number counts as 0). */
function toNumber(value: string) {
  return Number(value) || 0
}

/** Rounds to 2 decimals and drops trailing zeros: 12.5, 3, 0.25. */
function tidy(value: number) {
  return String(Math.round(value * 100) / 100)
}

/** "14:32" in South African time. */
function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Johannesburg' })
}

type StatusKind = 'low' | 'out'

// Fill colour of each block in the "Stock update" column.
const blockStyle: Record<StatusKind, string> = {
  low: 'bg-brand-caramel text-black-900',
  out: 'bg-red-700 text-white',
}

// The dots in the colour key above the table: the same fill colours as the blocks.
const dotStyle: Record<StatusKind, string> = {
  low: 'bg-brand-caramel',
  out: 'bg-red-700',
}

const legend: { kind: StatusKind; label: string }[] = [
  { kind: 'low', label: 'Low stock' },
  { kind: 'out', label: 'Out of stock' },
]

/** The coloured block for one item's stock level (none when there's enough, or no count yet). */
function statusBlocks(stock: ItemStock): { kind: StatusKind; text: string }[] {
  const blocks: { kind: StatusKind; text: string }[] = []
  if (stock.quantity !== '') {
    const quantity = toNumber(stock.quantity)
    if (quantity <= 0) blocks.push({ kind: 'out', text: 'Out of stock' })
    else if (quantity <= LOW_STOCK_AT) blocks.push({ kind: 'low', text: 'Low stock' })
  }
  return blocks
}

/** One item's saved stock for a day (works for any saved day, not only today). */
function itemIn(saved: SavedStock, key: string): ItemStock {
  const item = saved.items[key]
  if (item) return item
  // Carry over what an older version of the page saved.
  const old = saved.counts?.[key]
  if (old) {
    const left = toNumber(old.start) + toNumber(old.restocked) - toNumber(old.used)
    const touched = old.start || old.restocked || old.used
    return { ...emptyItem, quantity: touched ? tidy(left) : '' }
  }
  return { ...emptyItem, quantity: saved.quantities?.[key] ?? '' }
}

/** Every item of a day's stock list, in table order. */
function itemsOfDay(saved: SavedStock, groups: StockGroup[]) {
  return groups.flatMap((group) =>
    group.items.map((item) => ({ group, item, stock: itemIn(saved, `${group.id}/${item.id}`) }))
  )
}

/** How many items were counted, low and out of stock on a day (for the History list). */
function summarize(saved: SavedStock, groups: StockGroup[]) {
  const summary = { counted: 0, low: 0, out: 0 }
  for (const { stock } of itemsOfDay(saved, groups)) {
    if (stock.quantity !== '') summary.counted++
    for (const block of statusBlocks(stock)) {
      if (block.kind === 'low') summary.low++
      if (block.kind === 'out') summary.out++
    }
  }
  return summary
}

// Downloads a day's stock list for a branch as a spreadsheet, e.g. "nambita-stock-kwamashu-2026-12-04.csv".
function exportDay(saved: SavedStock, date: string, branchId: string, groups: StockGroup[]) {
  const rows: (string | number)[][] = [
    ['Nambita Cafe stock list'],
    ['Branch', cafeLocationsById[branchId]?.name ?? branchId],
    ['Date', formatLongDate(date)],
    [],
    ['Group', 'Item', 'Quantity', 'Stock update', 'Last updated'],
  ]
  for (const { group, item, stock } of itemsOfDay(saved, groups)) {
    rows.push([
      fullGroupTitle(group),
      item.name,
      stock.quantity,
      statusBlocks(stock)
        .map((block) => block.text)
        .join(', '),
      stock.updatedAt ? formatTime(stock.updatedAt) : '',
    ])
  }
  downloadCsv(`nambita-stock-${branchId}-${date}.csv`, rows)
}

interface Props {
  /** Today's date in South African time, as YYYY-MM-DD. */
  today: string
  /** The logged-in person's home branch (e.g. 'waterloo'), or null to use the branch last chosen on this device. */
  branchId: string | null
}

// No date or branch card on this page: it uses the person's home branch, or else the branch last chosen on this
// device (on the Checklist page).
export default function StockList({ today, branchId: homeBranchId }: Readonly<Props>) {
  return (
    <BranchDayPicker today={today} storagePrefix={STORAGE_PREFIX} hideCard fixedBranchId={homeBranchId}>
      {(branchId) => {
        const storeKey = dailyKey(STORAGE_PREFIX, today, branchId)
        // The key makes React start a fresh stock list whenever the branch (or day) changes.
        return <StockDay key={storeKey} storeKey={storeKey} today={today} branchId={branchId} />
      }}
    </BranchDayPicker>
  )
}

function StockDay({ storeKey, today, branchId }: Readonly<{ storeKey: string; today: string; branchId: string }>) {
  const [saved, setSaved] = useState(() => readDaily<SavedStock>(storeKey, { items: {}, notes: '' }))
  // The History panel's list of saved days (newest first), or null while it's closed.
  const [history, setHistory] = useState<{ date: string; saved: SavedStock }[] | null>(null)
  // Items added on this device, and the "Add stock item" form.
  const [addedItems, setAddedItems] = useState(readAddedItems)
  const [newName, setNewName] = useState('')
  const [newQuantity, setNewQuantity] = useState('')
  const [addError, setAddError] = useState('')
  const groups = groupsWith(addedItems)

  function saveAddedItems(next: StockGroup['items']) {
    setAddedItems(next)
    window.localStorage.setItem(ADDED_ITEMS_KEY, JSON.stringify(next))
  }

  // Adds the typed item to the "Added items" group, with its quantity for today.
  function addItem(event: React.FormEvent) {
    event.preventDefault()
    const name = newName.trim().replace(/\s+/g, ' ')
    if (!name) {
      setAddError('Type the item name.')
      return
    }
    const alreadyOnList = groups.some((group) => group.items.some((item) => item.name.toLowerCase() === name.toLowerCase()))
    if (alreadyOnList) {
      setAddError(`${name} is already on the stock list.`)
      return
    }
    // The name plus a short random code, so two items can never get the same id.
    const id = `${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${crypto.randomUUID().slice(0, 8)}`
    saveAddedItems([...addedItems, { id, name }])
    if (newQuantity !== '') {
      const key = `${ADDED_GROUP_ID}/${id}`
      update({ items: { ...saved.items, [key]: { ...emptyItem, quantity: newQuantity, updatedAt: new Date().toISOString() } } })
    }
    setNewName('')
    setNewQuantity('')
    setAddError('')
  }

  function update(patch: Partial<SavedStock>) {
    const next = { ...saved, ...patch }
    setSaved(next)
    saveDaily(storeKey, next)
  }

  function itemFor(key: string): ItemStock {
    return itemIn(saved, key)
  }

  // Saves a new quantity for one item and stamps "Last updated" with the current time.
  function setQuantity(key: string, quantity: string) {
    update({ items: { ...saved.items, [key]: { quantity, updatedAt: new Date().toISOString() } } })
  }

  // 🗑 clears today's entry. On an added item it removes the item from the list altogether.
  function clearItem(key: string, name: string) {
    const isAdded = key.startsWith(`${ADDED_GROUP_ID}/`)
    const question = isAdded ? `Remove ${name} from the stock list on this device?` : `Clear today's quantity for ${name}?`
    if (!window.confirm(question)) return
    if (isAdded) saveAddedItems(addedItems.filter((item) => `${ADDED_GROUP_ID}/${item.id}` !== key))
    update({ items: { ...saved.items, [key]: emptyItem } })
  }

  // Opens or closes the History panel; opening it reads the saved days fresh.
  function toggleHistory() {
    if (history) {
      setHistory(null)
      return
    }
    setHistory(
      savedDays(STORAGE_PREFIX, branchId).map((date) => ({
        date,
        saved: date === today ? saved : readDaily<SavedStock>(dailyKey(STORAGE_PREFIX, date, branchId), { items: {}, notes: '' }),
      }))
    )
  }

  const numberClass =
    'w-full min-w-0 rounded-lg border border-black-900/50 bg-white px-2 py-1.5 text-center text-base outline-none focus:border-black-900 focus:ring-1 focus:ring-black-900'

  return (
    <div className="space-y-6">
      {/* Which branch this stock list is for. */}
      <p className="text-sm font-bold uppercase tracking-[0.08em] text-black-900/80">
        Branch: <span className="text-black-900">{cafeLocationsById[branchId]?.name ?? branchId}</span>
      </p>

      {/* Add stock item: a new item for the list, with its quantity today. */}
      {/* The title sits above the card, outside its border. */}
      <section aria-labelledby="add-stock-title" className="space-y-3">
        <h2 id="add-stock-title" className="font-oswald text-2xl uppercase leading-none tracking-[0.04em]">
          Add stock item
        </h2>
        <form onSubmit={addItem} className="border border-black-900/60 bg-white p-5 sm:p-6">
          <div className="flex flex-col gap-3 sm:flex-row">
            <label className="sr-only" htmlFor="new-stock-name">
              Item name
            </label>
            <input
              id="new-stock-name"
              value={newName}
              onChange={(event) => setNewName(event.target.value)}
              placeholder="Item name"
              maxLength={60}
              className="flex-1 rounded-lg border border-black-900/50 bg-white px-4 py-3 text-base outline-none focus:border-black-900 focus:ring-1 focus:ring-black-900"
            />
            <label className="sr-only" htmlFor="new-stock-quantity">
              Quantity
            </label>
            <input
              id="new-stock-quantity"
              type="number"
              inputMode="decimal"
              min={0}
              step="any"
              value={newQuantity}
              onChange={(event) => setNewQuantity(event.target.value)}
              placeholder="Quantity"
              className="rounded-lg border border-black-900/50 bg-white px-4 py-3 text-base outline-none focus:border-black-900 focus:ring-1 focus:ring-black-900 sm:w-36"
            />
            <button
              type="submit"
              className="flex items-center justify-center gap-2 rounded-full bg-brand-yellow px-6 py-3 text-xs font-bold uppercase tracking-[0.12em] text-black-900 hover:bg-brand-caramel"
            >
              <svg aria-hidden viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" d="M12 5v14M5 12h14" />
              </svg>
              Add item
            </button>
          </div>
          {addError && (
            <p role="alert" className="mt-3 text-sm font-bold text-red-700">
              {addError}
            </p>
          )}
        </form>
      </section>

      <div className="flex items-center justify-between gap-3">
        {/* Colour key for the blocks in the "Stock update" column. */}
        <ul aria-label="Colour key" className="flex flex-wrap items-center justify-start gap-x-3 gap-y-1 text-xs sm:gap-x-6 sm:text-sm font-bold uppercase tracking-[0.04em]">
          {legend.map((entry) => (
            <li key={entry.kind} className="flex items-center gap-2">
              <span aria-hidden className={`h-4 w-4 rounded-full border border-black-900/60 ${dotStyle[entry.kind]}`} />
              {entry.label}
            </li>
          ))}
        </ul>

        <div className="ml-auto flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={toggleHistory}
            aria-expanded={history !== null}
            className={`flex items-center gap-1.5 rounded-lg border border-black-900/40 px-3 py-2 text-xs font-bold uppercase tracking-[0.08em] ${
              history ? 'bg-black-900 text-white' : 'bg-white text-black-900 hover:bg-black-100'
            }`}
          >
            <svg aria-hidden viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 12a9 9 0 1 0 3-6.7M3 4v4h4M12 7v5l3 2" />
            </svg>
            History
          </button>
          <button
            type="button"
            onClick={() => exportDay(saved, today, branchId, groups)}
            className="flex items-center gap-1.5 rounded-lg border border-black-900 bg-black-900 px-3 py-2 text-xs font-bold uppercase tracking-[0.08em] text-white hover:bg-black-700"
          >
            <svg aria-hidden viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v11m0 0l-4-4m4 4l4-4M5 19h14" />
            </svg>
            Export
          </button>
        </div>
      </div>

      {/* History: this branch's stock lists from the last week on this device, each one downloadable. */}
      {history && (
        <section className="rounded-2xl border border-black-900/60 bg-white p-5 sm:p-6">
          <h2 className="font-oswald text-2xl uppercase leading-none tracking-[0.04em]">Stock history</h2>
          <p className="mt-1 text-sm text-black-900/80">
            The last {DAYS_TO_KEEP} days saved on this device for {cafeLocationsById[branchId]?.name ?? branchId}.
          </p>
          {history.length === 0 ? (
            <p className="mt-4 text-sm font-bold">No saved stock lists yet.</p>
          ) : (
            <ul className="mt-4 divide-y divide-black-900/20 border-y border-black-900/20">
              {history.map((day) => {
                const summary = summarize(day.saved, groups)
                return (
                  <li key={day.date} className="flex flex-wrap items-center justify-between gap-3 py-3">
                    <div>
                      <p className="font-bold uppercase tracking-[0.04em]">
                        {formatLongDate(day.date)}
                        {day.date === today && <span className="ml-2 text-xs text-black-900/80">(today)</span>}
                      </p>
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        <span className="rounded-md bg-black-100 px-2.5 py-1 text-xs font-bold uppercase">
                          {summary.counted} counted
                        </span>
                        {summary.low > 0 && (
                          <span className={`rounded-md px-2.5 py-1 text-xs font-bold uppercase ${blockStyle.low}`}>
                            {summary.low} low
                          </span>
                        )}
                        {summary.out > 0 && (
                          <span className={`rounded-md px-2.5 py-1 text-xs font-bold uppercase ${blockStyle.out}`}>
                            {summary.out} out
                          </span>
                        )}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => exportDay(day.saved, day.date, branchId, groups)}
                      aria-label={`Download the stock list for ${formatLongDate(day.date)}`}
                      className="flex items-center gap-2 rounded-full bg-black-900 px-4 py-2 text-xs font-bold uppercase tracking-[0.12em] text-white hover:bg-black-700"
                    >
                      <svg aria-hidden viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v11m0 0l-4-4m4 4l4-4M5 19h14" />
                      </svg>
                      Download
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </section>
      )}

      {/* The whole stock list as one table: a black heading row per group, then one row per item. */}
      <div className="overflow-x-auto border border-black-900/60 bg-white">
        <table className="w-full min-w-[52rem] table-fixed border-collapse text-left">
          <thead>
            {/* Two warm colours, taking turns across the columns: Nambita yellow and orange (the table cells below match). */}
            <tr className="divide-x divide-black-900/60 border-b-2 border-black-900/60 font-oswald text-base font-semibold uppercase tracking-[0.06em] text-black-900">
              <th scope="col" className="w-[22%] bg-brand-yellow px-5 py-3">
                Item
              </th>
              <th scope="col" className="w-[13%] bg-orange-500 px-2 py-3 text-center">
                Quantity
              </th>
              <th scope="col" className="w-[33%] bg-brand-yellow px-2 py-3 text-center">
                Stock update
              </th>
              <th scope="col" className="w-[16%] bg-orange-500 px-2 py-3 text-center">
                Last updated
              </th>
              <th scope="col" className="w-[16%] bg-brand-yellow px-3 py-3 text-center">
                Action
              </th>
            </tr>
          </thead>
          {groups.map((group, groupIndex) => (
            <tbody key={group.id}>
              {/* A section (e.g. Drinks) gets one big black heading, before its first group. */}
              {group.section && group.section !== groups[groupIndex - 1]?.section && (
                <tr className="bg-black-900 text-white">
                  <th
                    scope="colgroup"
                    colSpan={5}
                    className="px-5 py-2 font-oswald text-xl font-medium uppercase leading-none tracking-[0.04em]"
                  >
                    {group.section}
                  </th>
                </tr>
              )}
              {/* Group heading: black, or a smaller grey sub-heading for groups inside a section. */}
              <tr className={group.section ? 'bg-black-600 text-white' : 'bg-black-900 text-white'}>
                <th
                  scope="colgroup"
                  colSpan={5}
                  className={
                    group.section
                      ? 'px-5 py-1.5 font-oswald text-lg font-medium uppercase leading-none tracking-[0.04em]'
                      : 'px-5 py-2 font-oswald text-xl font-medium uppercase leading-none tracking-[0.04em]'
                  }
                >
                  {group.title}
                </th>
              </tr>
              {group.items.map((item) => {
                const key = `${group.id}/${item.id}`
                const label = `${item.name} (${fullGroupTitle(group)})`
                const stock = itemFor(key)
                const status = statusBlocks(stock)
                const isLow = status.length > 0
                return (
                  // Each cell takes its column's colour (yellow or orange), the same as the column heading.
                  <tr
                    key={key}
                    className="divide-x divide-black-900/60 border-t border-black-900/60"
                  >
                    <th scope="row" className="bg-brand-yellow px-5 py-2 font-montserrat font-bold uppercase tracking-[0.04em]">
                      {item.name}
                    </th>
                    <td className="bg-orange-500 px-2 py-2">
                      <input
                        type="number"
                        inputMode="decimal"
                        min={0}
                        step="any"
                        aria-label={`${label} quantity`}
                        value={stock.quantity}
                        onChange={(event) => setQuantity(key, event.target.value)}
                        className={`${numberClass} font-bold ${isLow ? 'border-red-700 text-red-700' : ''}`}
                      />
                    </td>
                    <td className="bg-brand-yellow px-2 py-2">
                      {status.length === 0 ? (
                        <p className="text-center text-black-900/80">–</p>
                      ) : (
                        <div className="flex flex-wrap justify-center gap-1.5">
                          {status.map((block) => (
                            <span
                              key={block.kind}
                              className={`rounded-md px-2.5 py-1 text-xs font-bold uppercase tracking-[0.04em] ring-1 ring-black-900 ${blockStyle[block.kind]}`}
                            >
                              {block.text}
                            </span>
                          ))}
                        </div>
                      )}
                    </td>
                    <td className="bg-orange-500 px-2 py-2 text-center text-sm text-black-900">
                      {stock.updatedAt ? formatTime(stock.updatedAt) : '–'}
                    </td>
                    <td className="bg-brand-yellow px-3 py-2">
                      <div className="flex items-center justify-center gap-3">
                        <button
                          type="button"
                          onClick={() => clearItem(key, item.name)}
                          aria-label={`Clear today's entry for ${label}`}
                          title="Clear today's entry"
                          className="flex h-11 w-11 items-center justify-center rounded-full bg-red-700 text-white hover:bg-red-800"
                        >
                          <svg aria-hidden viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />
                          </svg>
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          ))}
        </table>
      </div>

      <p className="text-xs text-black-900/80">Saved automatically on this device. A new stock list starts each day.</p>
    </div>
  )
}
