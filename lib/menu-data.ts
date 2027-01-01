// The menu: every item customers can order, with its price and photo.
//
// To add, remove or re-price an item, edit `menuSections` below. That's the only place
// prices live. The checkout API re-reads prices from here, so what the customer is
// charged always matches this file.

export interface MenuItem {
  id: string
  name: string
  description: string
  price: number
  image: string
  /** true for a full photo (with a background) that should fill the card edge to edge with a soft shade.
   *  Leave it out for cut-out PNGs, which are shown whole on white. */
  fillPhoto?: boolean
  /** Optional close-up copy for the cart: the same picture with the empty space around it cut away
   *  (in public/Images/cart/). Leave it out and the cart uses `image`. */
  cartImage?: string
  /** A very light shade of the item's own colour (e.g. pink for the strawberry refresher), used as the
   *  background behind its photo in the cart. Leave it out and the photo sits on white. */
  tint?: string
}

export interface MenuSection {
  title: string
  items: MenuItem[]
}

export interface AddOn {
  id: string
  name: string
  price: number
}

export interface OrderLine {
  key: string
  item: MenuItem
  quantity: number
  addOns: AddOn[]
}

/** Price of one order line: the item plus its add-ons, times the quantity. */
export function lineTotal(line: OrderLine) {
  const addOnsTotal = line.addOns.reduce((sum, addOn) => sum + addOn.price, 0)
  return (line.item.price + addOnsTotal) * line.quantity
}

export const menuSections: MenuSection[] = [
  {
    title: 'Platters',
    items: [
      {
        id: 'platter-for-2',
        name: 'PLATTER FOR 2',
        description: '6 wings, 2 wors rolls and large chips, served with a 1.5L Coke. Made for sharing.',
        price: 200,
        image: '/Images/menu/platter-for-2.jpeg', tint: '#f2ede0',
        fillPhoto: true,
      },
    ],
  },
  {
    title: 'Original Wors Roll',
    items: [
      {
        id: 'wors-roll-combo',
        name: 'WORS ROLL COMBO',
        description: 'Grilled boerewors in a fresh roll with red onions, served with chips and a drink.',
        price: 65,
        image: '/Images/Remove Logo from Image-Photoroom.png', tint: '#f7eae2',
      },
    ],
  },
  {
    title: 'Original Wings ',
    items: [
      {
        id: 'wings-4-fries',
        name: '4 WINGS + FRIES ',
        description: '4 crumbed or flame-grilled wings served with a side of fries and a Coke.',
        price: 65,
        image: '/Images/IMG_4311.png', tint: '#f4e8df',
      },
      {
        id: 'wings-6-fries',
        name: '6 WINGS + FRIES + COKE',
        description: '6 crumbed or flame-grilled wings served with a side of fries and a Coke.',
        price: 85,
        image: '/Images/menu/wings-combo.png', tint: '#f5e6e0',
      },
    ],
  },
  {
    title: 'Sandwiches',
    items: [
      {
        id: 'cheesy-chicken-mayo-sandwich',
        name: 'CHEESY CHICKEN & MAYO SANDWICH',
        description: 'Toasted sandwich filled with chicken, creamy mayo and melted cheese.',
        price: 45,
        image: '/Images/IMG_8683.PNG', tint: '#f8eedd',
      },
    ],
  },
  {
    title: 'Breakfast',
    items: [
      {
        id: 'muesli',
        name: 'MUESLI',
        description: 'Crunchy muesli layered with creamy yoghurt and fresh berries.',
        price: 45,
        image: '/Images/IMG_8685.PNG', tint: '#f7ebe4',
      },
    ],
  },
  {
    title: 'Original Drinks',
    items: [
      { id: 'smoothie', name: 'SMOOTHIE', description: 'Freshly blended smoothie, cold and refreshing.', price: 55, image: '/Images/ChatGPT Image Jul 13, 2026, 04_12_00 PM-Photoroom.png', tint: '#eee4e1', cartImage: '/Images/cart/smoothie.png' },
      { id: 'iced-coffee', name: 'ICED COFFEE', description: 'Cold coffee over ice for a fresh pick-me-up.', price: 35, image: '/Images/ChatGPT Image Jul 13, 2026, 04_26_07 PM-Photoroom.png', tint: '#f0e8e0', cartImage: '/Images/cart/iced-coffee.png' },
      { id: 'strawberry-refresher', name: 'STRAWBERRY REFRESHER', description: 'Sparkling strawberry drink served ice cold.', price: 25, image: '/Images/menu/strawberry-refresher.png', tint: '#f7e1e1', cartImage: '/Images/cart/strawberry-refresher.png' },
      { id: 'bubblegum-refresher', name: 'BUBBLEGUM REFRESHER', description: 'Sparkling bubblegum-flavoured drink served ice cold.', price: 25, image: '/Images/menu/bubblegum-refresher.png', tint: '#e0f5fa', cartImage: '/Images/cart/bubblegum-refresher.png' },
      { id: 'coke', name: 'COKE', description: 'Classic chilled coke served cold.', price: 15, image: '/Images/pngwing.com (1).png', tint: '#f7e4e6', cartImage: '/Images/cart/coke.png' },
      { id: 'aquelle-still-water', name: 'AQUELLÉ STILL WATER', description: 'Chilled still spring water, 500ml.', price: 12, image: '/Images/Default-Product-Default-WF-null.jpg', tint: '#e3eef6' },
      { id: 'thirsti-sparkling-water', name: 'THIRSTI SPARKLING WATER', description: 'Chilled sparkling water, served cold.', price: 13, image: '/Images/silo-product-image-v2-31Mar2022-180133-6009880243020-Straight_on-16516-1103_400Wx400H.jpg', tint: '#e3eef6' },
    ],
  },
  {
    title: 'Sides',
    items: [
      { id: 'fried-chips', name: 'FRIED CHIPS', description: 'Golden, crispy fried chips.', price: 20, image: '/Images/menu/fried-chips.png', tint: '#fbf2df' },
    ],
  },
]

export const menuItemsById: Record<string, MenuItem> = Object.fromEntries(
  menuSections.flatMap((section) => section.items.map((item) => [item.id, item]))
)

export const MAX_LINE_QUANTITY = 50

/**
 * Rebuilds a cart line from untrusted input (the browser, or a cart saved by an older
 * version of the site) using the current menu. Only the item id and quantity are kept;
 * name and price always come from the menu. Returns null if the line isn't valid.
 * Add-ons are dropped: there is no priced add-on list to check them against.
 */
export function parseOrderLine(value: unknown): OrderLine | null {
  const line = value as { key?: unknown; item?: { id?: unknown }; quantity?: unknown } | null
  const id = line?.item?.id
  const item = typeof id === 'string' && Object.hasOwn(menuItemsById, id) ? menuItemsById[id] : undefined
  const quantity = line?.quantity
  if (!item || typeof quantity !== 'number' || !Number.isInteger(quantity) || quantity < 1 || quantity > MAX_LINE_QUANTITY) {
    return null
  }
  const key = typeof line?.key === 'string' && line.key.length <= 100 ? line.key : `${item.id}-${quantity}`
  return { key, item, quantity, addOns: [] }
}
