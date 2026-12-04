// THE STOCK LIST: every item counted on /dashboard/stock, grouped by what it's used for.
// To add, remove or rename an item, change it here. Item ids must be unique within their group.

export interface StockGroup {
  id: string
  title: string
  items: { id: string; name: string }[]
}

/** An item counts as "low stock" when its Quantity is this number or lower. */
export const LOW_STOCK_AT = 2

// Builds a group from plain names; each item's id is made from its name ("Chip seasoning" → "chip-seasoning").
function group(id: string, title: string, names: string[]): StockGroup {
  return { id, title, items: names.map((name) => ({ id: name.toLowerCase().replace(/\s+/g, '-'), name })) }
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
  group('smoothie', 'Drinks: Smoothie', ['Berries', 'Vanilla yoghurt', 'Sugar', 'Banana', 'Ice', 'Cups', 'Lids']),
  group('iced-coffee', 'Drinks: Iced coffee', [
    'Coffee',
    'Ice',
    'Milk',
    'Sugar',
    'Syrup',
    'Packaging',
    'Lids',
    'Straws',
    'Cookie',
  ]),
  group('hot-coffee', 'Drinks: Hot coffee', ['Coffee', 'Sugar', 'Milk', 'Lids', 'Cups']),
  group('cold-drinks', 'Drinks: Cold drinks', ['Still water', 'Coke']),
  group('sauces', 'Sauces', ['BBQ sauce', 'Tomato sauce', 'Chilli sauce']),
  group('extras', 'Extras', ['Serviettes', 'Paper towel']),
  group('snacks', 'Snacks', ['Simba', 'Lays', 'Fritos', 'Doritos']),
  group('detergents', 'Detergents', ['Dish washer', 'Dish cloth', 'Scrubber', 'Dry cloth', 'Sponges', 'Bin bags']),
  group('other', 'Other', ['Food packets']),
]
