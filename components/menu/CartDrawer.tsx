'use client'

import Image from 'next/image'
import Link from 'next/link'
import { AnimatePresence, motion } from 'framer-motion'
import { useEffect } from 'react'
import { cartSubtotal, useCart } from '@/lib/cart'
import { closeCartDrawer, useCartDrawerOpen } from '@/lib/cart-drawer'
import { MAX_LINE_QUANTITY, lineTotal } from '@/lib/menu-data'

// The slide-in "Your Order" panel. Opened from the navbar cart icon or after adding an item.
export default function CartDrawer() {
  const { cart, removeFromCart, updateQuantity } = useCart()
  const isOpen = useCartDrawerOpen()

  // While the cart is open it covers the whole screen, so stop the page behind it from scrolling.
  useEffect(() => {
    if (!isOpen) return
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previous
    }
  }, [isOpen])

  // What the cart shows at the bottom. These are only for display: the checkout server works out
  // the real amount charged from lib/menu-data.ts.
  const cartTotal = cartSubtotal(cart)
  // There are no promo codes yet, so the discount is always R0.00. When promos are added, the discount
  // must also be checked and applied on the server (app/api/checkout/route.ts), never only here.
  const promoDiscount = 0
  const subtotal = cartTotal - promoDiscount

  return (
      <AnimatePresence>
        {isOpen && (
          <motion.div
            className="fixed inset-0 z-[120] flex justify-end bg-black/50"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeCartDrawer}
          >
            {/* Full screen on every device, so the cart covers the whole page while it's open. */}
            <motion.div
              className="flex h-full w-full flex-col bg-white"
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
              onClick={(event) => event.stopPropagation()}
            >
              {/* The Back button with the panel's heading right underneath it, both on the left. Same side padding
                  (px-5) and width (max-w-2xl) as the item list below, so they line up with the left edge of the items. */}
              <div className="px-5 pt-4">
                <div className="mx-auto flex w-full max-w-2xl flex-col items-start gap-1">
                  {/* Back closes the cart and returns to the page underneath. `-ml-4` cancels its own side padding and the
                      empty space inside the arrow drawing, so the arrow's tip lines up with the heading's first letter. */}
                  <button
                    type="button"
                    onClick={closeCartDrawer}
                    className="-ml-4 flex h-11 items-center gap-1 px-2 font-dm-sans text-sm font-extrabold uppercase tracking-[0.05em] text-black-900 transition-opacity duration-200 hover:opacity-60"
                  >
                    <svg viewBox="0 0 24 24" fill="none" className="h-6 w-6" aria-hidden="true">
                      <path d="M15 5l-7 7 7 7" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                    Back
                  </button>
                  <h3 className="font-teko text-3xl font-light leading-none tracking-[0.05em] text-black-900 sm:text-4xl">
                    Your Food Cart
                  </h3>
                </div>
              </div>

              {cart.length === 0 ? (
                <div className="flex flex-1 flex-col items-center justify-center gap-2 p-5 text-center">
                  <p className="font-teko text-xl uppercase tracking-[0.05em] text-black-900">Your cart is empty</p>
                  <p className="text-sm text-black-900/70">Add something tasty from the menu.</p>
                </div>
              ) : (
                <>
                  <div className="flex-1 overflow-y-auto overscroll-contain p-5">
                    {/* Centred column so lines don't stretch across a wide desktop screen. Each row is one item
                        inside the bordered box: photo on the left, then name, price and the − 1 + control. */}
                    <div className="mx-auto flex w-full max-w-2xl flex-col">
                    {cart.map((line, index) => {
                      const isFirst = index === 0
                      const isLast = index === cart.length - 1
                      return (
                      <div key={line.key} className="flex">
                        {/* The item. Each row draws its own piece of the box (sides always, top on the first row,
                            bottom on the last row), so all the rows together look like one rounded box.
                            The outside edges are a strong 2px black (`border-x-2`, `border-t-2`, `border-b-2`, `border-black-900`).
                            The thin light line at the top of the other rows is the divider between items. */}
                        <div
                          className={`relative flex min-w-0 flex-1 items-center gap-4 border-x-2 border-black-900 px-4 py-4 sm:px-5 ${
                            isFirst ? 'rounded-t-2xl border-t-2' : 'border-t border-t-black/10'
                          } ${isLast ? 'rounded-b-2xl border-b-2' : ''}`}
                        >
                          {/* The photo's box, first on the left. Thin light border and rounded-xl corners (12px, a step smaller than
                              the outer box's 16px so it looks in proportion). The fill is the item's own light colour (`tint` in
                              lib/menu-data.ts, e.g. pink for the strawberry refresher); white if the item has no tint. */}
                          <div
                            className="relative h-24 w-24 shrink-0 overflow-hidden rounded-xl border border-black/10 bg-white sm:h-32 sm:w-32"
                            style={line.item.tint ? { backgroundColor: line.item.tint } : undefined}
                          >
                            {/* `inset-2` (`sm:inset-3`) leaves 8px (12px on bigger screens) of white space around the
                                picture inside its box. Full photos fill that inner area (with slightly rounded corners);
                                cut-out PNGs fit inside it and are never cropped.
                                `cartImage` (the drinks) is a close-up copy with the empty space trimmed off, so it looks bigger.
                                `mix-blend-multiply` blends a white photo background (like the 4 Wings photo) into the tint. */}
                            <div className="absolute inset-2 overflow-hidden rounded-lg sm:inset-3">
                              <Image
                                src={line.item.cartImage ?? line.item.image}
                                alt={line.item.name}
                                fill
                                sizes="112px"
                                className={line.item.fillPhoto ? 'object-cover' : 'object-contain mix-blend-multiply'}
                              />
                            </div>
                          </div>
                          {/* The item name, the price underneath, then the − 1 + control. The column is at least as tall
                              as the photo (min-h-24, sm:min-h-32), and `mt-auto` pushes the − 1 + control to its bottom,
                              so the name lines up with the top of the photo and the control with the bottom.
                              The right padding (pr-8) on the name keeps it from running under the X (remove) button. */}
                          <div className="flex min-h-24 min-w-0 flex-1 flex-col sm:min-h-32">
                            <p className="pr-8 font-dm-sans text-base font-black uppercase leading-snug tracking-[0.03em] text-black-900 sm:text-lg">
                              {line.item.name}
                            </p>
                            <p className="mt-1 font-dm-sans text-base font-extrabold text-black-900 sm:text-lg">
                              R{lineTotal(line).toFixed(2)}
                            </p>
                            {line.addOns.length > 0 && (
                              <p className="mt-1 text-xs text-black-900/70">
                                + {line.addOns.map((addOn) => addOn.name).join(', ')}
                              </p>
                            )}
                            {/* The − 1 + control, lying flat under the price: − on the left, + on the right.
                                `border-2 border-black-900` gives it a strong, thick black outline; `rounded-full` makes it a soft pill shape.
                                The − and + are large and black-weight (`text-2xl font-black`) for strong contrast; when a button
                                can't be used (− at 1, + at 50) it fades only to half (`disabled:opacity-50`) so it stays readable. */}
                            <div className="mt-auto inline-flex items-center gap-1 self-start rounded-full border-2 border-black-900 bg-white px-0.5">
                              <button
                                type="button"
                                aria-label={`Decrease ${line.item.name} quantity`}
                                onClick={() => updateQuantity(line.key, line.quantity - 1)}
                                disabled={line.quantity <= 1}
                                className="flex h-10 w-10 items-center justify-center rounded-full text-2xl font-black leading-none text-black-900 transition-opacity duration-200 hover:opacity-60 disabled:cursor-not-allowed disabled:opacity-50"
                              >
                                −
                              </button>
                              <span className="w-6 text-center font-dm-sans text-base font-bold text-black-900">{line.quantity}</span>
                              <button
                                type="button"
                                aria-label={`Increase ${line.item.name} quantity`}
                                onClick={() => updateQuantity(line.key, line.quantity + 1)}
                                disabled={line.quantity >= MAX_LINE_QUANTITY}
                                className="flex h-10 w-10 items-center justify-center rounded-full text-2xl font-black leading-none transition-opacity duration-200 hover:opacity-60 disabled:cursor-not-allowed disabled:opacity-50"
                              >
                                {/* The + sits in its own small full-blue circle (`brand-blue`) with a white +, inside the pill.
                                    The button itself stays 40px so it's still easy to tap. */}
                                <span className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-brand-blue bg-brand-blue text-white">+</span>
                              </button>
                            </div>
                          </div>

                          {/* Remove: an X pinned to the item box's top-right corner (the box is `relative`, this is
                              `absolute`). Screen readers hear "Remove <item>" from the aria-label. */}
                          <button
                            type="button"
                            aria-label={`Remove ${line.item.name}`}
                            onClick={() => removeFromCart(line.key)}
                            // Black fill and border with a white X, 4px in from the item's top-right corner. Its corners follow
                            // the corner it sits in: rounded (`rounded-xl`, 12px = the box's 16px minus the 4px gap) on the
                            // first item, where the box's top corner is rounded; square on the others, whose corners are square.
                            className={`absolute right-1 top-1 flex h-10 w-10 items-center justify-center border border-black-900 bg-black-900 text-white transition-opacity duration-200 hover:opacity-60 ${
                              isFirst ? 'rounded-xl' : 'rounded-none'
                            }`}
                          >
                            {/* The same drawn X as the cart's close button, a little smaller. */}
                            <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5" aria-hidden="true">
                              <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
                            </svg>
                          </button>
                        </div>
                      </div>
                      )
                    })}
                    </div>
                  </div>

                  <div className="p-5">
                    <div className="mx-auto w-full max-w-2xl">
                    {/* Cart total, then Promo discount, then Subtotal (what the customer pays). Each row: label on
                        the left, amount on the right. Subtotal is bigger and bolder so it stands out. `tabular-nums`
                        gives every digit the same width, so the amounts line up under each other. */}
                    <div className="flex items-baseline justify-between font-dm-sans text-base tracking-[0.03em] text-black-900/70">
                      <span>Cart total</span>
                      <span className="tabular-nums">R{cartTotal.toFixed(2)}</span>
                    </div>
                    <div className="mt-2 flex items-baseline justify-between font-dm-sans text-base tracking-[0.03em] text-black-900/70">
                      <span>Promo discount</span>
                      <span className="tabular-nums">−R{promoDiscount.toFixed(2)}</span>
                    </div>
                    {/* Subtotal, under a dashed "cut line" (border-dashed), like the tear-off line on a receipt. */}
                    <div className="mt-3 flex items-baseline justify-between border-t-2 border-dashed border-black-900 pt-3 font-dm-sans text-lg font-black tracking-[0.03em] text-black-900 sm:text-xl">
                      <span>Subtotal</span>
                      <span className="tabular-nums">R{subtotal.toFixed(2)}</span>
                    </div>
                    <Link
                      href="/checkout"
                      onClick={closeCartDrawer}
                      // `rounded-xl` gives soft corners and `normal-case` keeps the text as typed (the shared `btn` style is
                      // fully round and all capitals), matching the cart's boxes and the lines above.
                      className="btn mt-4 flex w-full rounded-xl bg-black-900 normal-case text-white"
                    >
                      Proceed to Checkout
                    </Link>
                    </div>
                  </div>
                </>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
  )
}
