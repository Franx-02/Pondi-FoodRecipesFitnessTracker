import type { AisleId, Supermarket } from '@/domain/types';

export const AISLE_LABELS: Record<AisleId, string> = {
  'fruit-veg': 'Frutas y verduras',
  'meat-fish': 'Carnicería y pescadería',
  'dairy-eggs': 'Lácteos y huevos',
  bakery: 'Panadería',
  cupboard: 'Despensa',
  'herbs-spices': 'Especias',
  frozen: 'Congelados',
  'world-foods': 'Internacional',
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

/** Most Spanish supermarkets lay the shop out in roughly this order. */
const DEFAULT_ORDER: AisleId[] = [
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
    priceIndex: 0.88,
    aisleOrder: [
      'fruit-veg',
      'bakery',
      'cupboard',
      'herbs-spices',
      'world-foods',
      'meat-fish',
      'dairy-eggs',
      'frozen',
    ],
  },
  {
    id: 'lidl',
    name: 'Lidl',
    priceIndex: 0.9,
    aisleOrder: [
      'bakery',
      'fruit-veg',
      'cupboard',
      'herbs-spices',
      'world-foods',
      'meat-fish',
      'dairy-eggs',
      'frozen',
    ],
  },
  { id: 'dia', name: 'Dia', priceIndex: 0.94, aisleOrder: DEFAULT_ORDER },
  { id: 'alcampo', name: 'Alcampo', priceIndex: 0.97, aisleOrder: DEFAULT_ORDER },
  { id: 'mercadona', name: 'Mercadona', priceIndex: 1.0, aisleOrder: DEFAULT_ORDER },
  { id: 'carrefour', name: 'Carrefour', priceIndex: 1.03, aisleOrder: DEFAULT_ORDER },
  {
    id: 'corte-ingles',
    name: 'El Corte Inglés',
    priceIndex: 1.28,
    aisleOrder: [
      'fruit-veg',
      'meat-fish',
      'dairy-eggs',
      'bakery',
      'world-foods',
      'cupboard',
      'herbs-spices',
      'frozen',
    ],
  },
];

export const DEFAULT_SUPERMARKET_ID = 'mercadona';

export function findSupermarket(id: string): Supermarket | undefined {
  return SUPERMARKETS.find((s) => s.id === id);
}

/**
 * Resolving a retailer never fails — an unknown id falls back to the default so
 * a stale persisted preference cannot break pricing.
 */
export function resolveSupermarket(id: string): Supermarket {
  const found = findSupermarket(id) ?? findSupermarket(DEFAULT_SUPERMARKET_ID);
  if (!found) throw new Error('El catálogo de supermercados está vacío');
  return found;
}
