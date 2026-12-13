// A menu item's photo box, used by MenuItemCard and ItemOrderModal. Full photos (`fillPhoto` in
// lib/menu-data.ts) are cropped to fill it right up to the rounded corners, with a soft shade. Cut-out PNGs
// are shown whole on plain white, so they blend into the white card and no food is ever cut off.
// With `tinted` (used by the item pop-up), cut-outs sit on the item's own light colour (`tint` in lib/menu-data.ts) instead.

import Image from 'next/image'
import type { MenuItem } from '@/lib/menu-data'

export default function MenuItemPhoto({
  item,
  sizes,
  className = '',
  loading = 'lazy',
  tinted = false,
}: Readonly<{
  item: MenuItem
  sizes: string
  /** Size of the box, e.g. 'aspect-[4/3]'. */
  className?: string
  /** 'eager' for photos on screen as soon as the page opens (top of the menu); 'lazy' waits until scrolled near. */
  loading?: 'eager' | 'lazy'
  /** true to put the item's own light colour (`tint`) behind the photo instead of white. */
  tinted?: boolean
}>) {
  const tint = tinted ? item.tint : undefined
  return (
    <div
      className={`relative w-full overflow-hidden bg-white ${className}`}
      style={tint ? { backgroundColor: tint } : undefined}
    >
      {item.fillPhoto ? (
        <>
          {/* `object-[center_70%]` keeps the food (usually lower in the photo) in view when the edges are cropped. */}
          <Image src={item.image} alt={item.name} fill sizes={sizes} loading={loading} className="object-cover object-[center_70%]" />
          {/* The shade: darker at the top corners and the bottom, clear in the middle. */}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black-900/35 via-transparent to-black-900/40"
          />
        </>
      ) : (
        // Small margin so a cut-out never touches the edge. No shade, so the background blends straight into the card.
        <div className="absolute inset-4 sm:inset-5">
          {/* `mix-blend-multiply` lets a white photo background (like the 4 Wings photo) take on the tint. */}
          <Image
            src={item.image}
            alt={item.name}
            fill
            sizes={sizes}
            loading={loading}
            className={tint ? 'object-contain mix-blend-multiply' : 'object-contain'}
          />
        </div>
      )}
    </div>
  )
}
