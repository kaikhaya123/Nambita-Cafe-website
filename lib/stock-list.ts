// THE STOCK LIST: every item counted on /dashboard/stock, grouped by what it's used for.
// To add, remove or rename an item, change it here. Item ids must be unique within their group.

export interface StockGroup {
  id: string
  title: string
  items: { id: string; name: string }[]
  /** Groups that share a section (e.g. "Drinks") sit together under one big heading in the table. */
  section?: string
}

/** A group's full name, e.g. "Drinks: Smoothie" (or just "Wings" when it has no section). */
export function fullGroupTitle(group: StockGroup) {
  return group.section ? `${group.section}: ${group.title}` : group.title
}

/** An item counts as "low stock" when its Quantity is this number or lower. */
export const LOW_STOCK_AT = 2

// Builds a group from plain names; each item's id is made from its name ("Chip seasoning" → "chip-seasoning").
function group(id: string, title: string, names: string[], section?: string): StockGroup {
  return { id, title, section, items: names.map((name) => ({ id: name.toLowerCase().replace(/\s+/g, '-'), name })) }
}

export const stockList: StockGroup[] = [
  group('wors-roll', 'Wors roll', ['Rolls', 'Wors', 'Onions', 'Packaging', 'Oil']),
  group('frozen-chips', 'Frozen chips', ['Potatoes', 'Salt', 'Pepper', 'Chip seasoning', 'Packaging', 'Oil']),
  group('wings', 'Wings', [
    'Wings portions',
    'Soy sauce',
    'Chicken spice',
    'Salt',
    'Pepper',
    'Six gun grill',
    'BBQ sauce',
    'Butter',
    'Onion powder',
    'Garlic powder',
    'Cayenne powder',
    'Paprika',
    'Mixed herbs',
    'Honey',
    'Chilli flakes',
  ]),
  // The four drink groups share the "Drinks" section: one big DRINKS heading in the table.
  group('smoothie', 'Smoothie', ['Berries', 'Vanilla yoghurt', 'Sugar', 'Banana', 'Ice', 'Cups', 'Lids'], 'Drinks'),
  group('iced-coffee', 'Iced coffee', [
    'Coffee',
    'Ice',
    'Milk',
    'Sugar',
    'Syrup',
    'Packaging',
    'Lids',
    'Straws',
    'Cookie',
  ], 'Drinks'),
  group('hot-coffee', 'Hot coffee', ['Coffee', 'Sugar', 'Milk', 'Lids', 'Cups'], 'Drinks'),
  group('cold-drinks', 'Cold drinks', ['Still water', 'Coke'], 'Drinks'),
  group('sauces', 'Sauces', ['BBQ sauce', 'Tomato sauce', 'Chilli sauce']),
  group('extras', 'Extras', ['Serviettes', 'Paper towel']),
  group('snacks', 'Snacks', ['Simba', 'Lays', 'Fritos', 'Doritos']),
  group('detergents', 'Detergents', ['Dish washer', 'Dish cloth', 'Scrubber', 'Dry cloth', 'Sponges', 'Bin bags']),
  group('other', 'Other', ['Food packets']),
]
