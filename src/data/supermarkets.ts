import type { AisleId, Supermarket } from '@/domain/types';

export const AISLE_LABELS: Record<AisleId, string> = {
  'fruit-veg': 'Fruit & veg',
  'meat-fish': 'Meat & fish',
  'dairy-eggs': 'Dairy & eggs',
  bakery: 'Bakery',
  cupboard: 'Cupboard',
  'herbs-spices': 'Herbs & spices',
  frozen: 'Frozen',
  'world-foods': 'World foods',
};

export const AISLE_EMOJI: Record<AisleId, string> = {
  'fruit-veg': '🥦',
  'meat-fish': '🐟',
  'dairy-eggs': '🥚',
  bakery: '🥖',
  cupboard: '🥫',
  'herbs-spices': '🌿',
  frozen: '🧊',
  'world-foods': '🌏',
};

const STANDARD_ORDER: AisleId[] = [
  'fruit-veg',
  'bakery',
  'meat-fish',
  'dairy-eggs',
  'cupboard',
  'herbs-spices',
  'world-foods',
  'frozen',
];

export const SUPERMARKETS: Supermarket[] = [
  {
    id: 'aldi',
    name: 'Aldi',
    priceIndex: 0.82,
    aisleOrder: ['fruit-veg', 'bakery', 'cupboard', 'herbs-spices', 'world-foods', 'meat-fish', 'dairy-eggs', 'frozen'],
  },
  {
    id: 'lidl',
    name: 'Lidl',
    priceIndex: 0.84,
    aisleOrder: ['bakery', 'fruit-veg', 'cupboard', 'herbs-spices', 'world-foods', 'meat-fish', 'dairy-eggs', 'frozen'],
  },
  { id: 'asda', name: 'Asda', priceIndex: 0.93, aisleOrder: STANDARD_ORDER },
  { id: 'morrisons', name: 'Morrisons', priceIndex: 0.96, aisleOrder: STANDARD_ORDER },
  { id: 'tesco', name: 'Tesco', priceIndex: 1.0, aisleOrder: STANDARD_ORDER },
  { id: 'sainsburys', name: "Sainsbury's", priceIndex: 1.04, aisleOrder: STANDARD_ORDER },
  {
    id: 'waitrose',
    name: 'Waitrose',
    priceIndex: 1.24,
    aisleOrder: ['fruit-veg', 'meat-fish', 'dairy-eggs', 'bakery', 'world-foods', 'cupboard', 'herbs-spices', 'frozen'],
  },
];

export const DEFAULT_SUPERMARKET_ID = 'tesco';

export function findSupermarket(id: string): Supermarket | undefined {
  return SUPERMARKETS.find((s) => s.id === id);
}

/**
 * Resolving a retailer never fails — an unknown id falls back to the default so
 * a stale persisted preference cannot break pricing.
 */
export function resolveSupermarket(id: string): Supermarket {
  const found = findSupermarket(id) ?? findSupermarket(DEFAULT_SUPERMARKET_ID);
  if (!found) throw new Error('Supermarket catalog is empty');
  return found;
}
