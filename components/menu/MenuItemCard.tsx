'use client'

// One menu item: photo, name, price, and a quick "Add to Cart" button. Clicking the photo opens ItemOrderModal.

import { motion } from 'framer-motion'
import MenuItemPhoto from '@/components/menu/MenuItemPhoto'
import type { MenuItem } from '@/lib/menu-data'
import { pageEase } from '@/lib/motion'

export default function MenuItemCard({
  item,
  index,
  onSelect,
  onQuickAdd,
  loadImmediately = false,
}: Readonly<{
  item: MenuItem
  index: number
  onSelect: (item: MenuItem) => void
  onQuickAdd: (item: MenuItem) => void
  /** true for cards at the top of the menu, so their photo isn't held back until scrolled to. */
  loadImmediately?: boolean
}>) {
  return (
    <motion.div
      className="overflow-hidden rounded-2xl border border-black/10 bg-white transition-shadow duration-200 hover:shadow-md"
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.5, ease: pageEase, delay: (index % 3) * 0.07 }}
    >
      <button
        type="button"
        onClick={() => onSelect(item)}
        className="block w-full text-left"
      >
        {/* Fills the card's rounded top corners with a soft shade (see MenuItemPhoto). */}
        <MenuItemPhoto
          item={item}
          // The menu grid is 2 cards wide on phones and tablets, 3 from `lg` up (see MenuSection.tsx).
          sizes="(min-width: 1024px) 33vw, 50vw"
          className="aspect-square sm:aspect-[4/3]"
          loading={loadImmediately ? 'eager' : 'lazy'}
        />
        <div className="p-3 pb-1.5 sm:p-3.5 sm:pb-0">
          <h3 className="font-teko text-[0.88rem] sm:text-[0.98rem] uppercase leading-tight tracking-[0.02em] sm:tracking-[0.03em] text-black-900 md:text-[1.05rem] md:tracking-[0.04em]">
            {item.name}
          </h3>
          <p className="type-subtitle tabular-nums mt-1.5 text-[0.88rem] sm:text-[0.98rem] font-black leading-tight tracking-tight text-black-900 md:text-[1.05rem]">
            R{item.price.toFixed(2)}
          </p>
        </div>
      </button>
      <div className="p-3 pt-2.5 sm:p-3.5 sm:pt-2.5">
        <button
          type="button"
          onClick={() => onQuickAdd(item)}
          // `rounded-2xl` = the same corner radius as the card itself, so the button's corners echo the card's.
          className="btn btn-sm flex w-full gap-1.5 rounded-2xl bg-brand-yellow px-2 sm:px-4 text-black transition-opacity hover:opacity-85"
        >
          {/* The + in a black circle. For strong contrast the + is white, large for the circle and drawn with thick lines (strokeWidth 4). */}
          <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-black-900 text-white sm:h-6 sm:w-6">
            <svg viewBox="0 0 24 24" fill="none" className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true">
              <path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
            </svg>
          </span>
          {/* In its own <span>: the button's `gap-1.5` sets the space between the + circle and the words.
              On phones (two narrow cards side by side) the words are a size smaller (`text-sm`) and the button's
              side padding is trimmed (`px-2`), so "+ Add to Cart" fits on one line. `whitespace-nowrap` stops it
              wrapping. From `sm` up it's the normal size again. */}
          <span className="whitespace-nowrap text-sm sm:text-base">Add to Cart</span>
        </button>
      </div>
    </motion.div>
  )
}
