import { CATALOG } from '@/data/catalog';
import { INGREDIENTS } from '@/data/ingredients';
import { resolveSupermarket } from '@/data/supermarkets';
import {
  estimateCostPerServing,
  estimateRecipeCost,
  formatMoney,
  packPriceAt,
  roundMoney,
  scaleQuantity,
  unitPriceAt,
} from '@/domain/pricing';
import type { Recipe } from '@/domain/types';

const tesco = resolveSupermarket('tesco');
const aldi = resolveSupermarket('aldi');
const waitrose = resolveSupermarket('waitrose');

function recipe(overrides: Partial<Recipe> = {}): Recipe {
  return {
    id: 'test',
    title: 'Test',
    summary: '',
    cuisine: 'british',
    proteinFamily: 'grain',
    diets: ['omnivore'],
    allergens: [],
    appliances: ['hob'],
    baseServings: 2,
    prepMinutes: 5,
    cookMinutes: 10,
    // 1000g pack of basmati at £1.90 → £0.19 for 100g.
    ingredients: [{ ingredientId: 'basmati', quantity: 100 }],
    steps: ['a', 'b', 'c'],
    nutritionPerServing: { calories: 300, protein: 10, carbs: 40, fat: 5, fibre: 3 },
    emoji: '🍚',
    accent: '#000000',
    ...overrides,
  };
}

describe('roundMoney', () => {
  it('rounds to the penny', () => {
    expect(roundMoney(1.005)).toBe(1.01);
    expect(roundMoney(2.344)).toBe(2.34);
    expect(roundMoney(0)).toBe(0);
  });

  it('does not accumulate float error', () => {
    expect(roundMoney(0.1 + 0.2)).toBe(0.3);
  });
});

describe('formatMoney', () => {
  it('always shows two decimals with a pound sign', () => {
    expect(formatMoney(5)).toBe('£5.00');
    expect(formatMoney(5.5)).toBe('£5.50');
    expect(formatMoney(0.005)).toBe('£0.01');
  });
});

describe('unitPriceAt', () => {
  it('divides the pack price by the pack size', () => {
    const basmati = INGREDIENTS.basmati!;
    expect(unitPriceAt(basmati, tesco)).toBeCloseTo(1.9 / 1000, 6);
  });

  it('applies the retailer price index', () => {
    const basmati = INGREDIENTS.basmati!;
    expect(unitPriceAt(basmati, aldi)).toBeLessThan(unitPriceAt(basmati, tesco));
    expect(unitPriceAt(basmati, waitrose)).toBeGreaterThan(unitPriceAt(basmati, tesco));
  });

  it('returns zero rather than dividing by a zero pack size', () => {
    expect(unitPriceAt({ ...INGREDIENTS.basmati!, packSize: 0 }, tesco)).toBe(0);
  });
});

describe('packPriceAt', () => {
  it('scales the shelf price by the retailer index', () => {
    const basmati = INGREDIENTS.basmati!;
    expect(packPriceAt(basmati, tesco)).toBe(1.9);
    expect(packPriceAt(basmati, aldi)).toBe(roundMoney(1.9 * 0.82));
  });
});

describe('scaleQuantity', () => {
  it('scales linearly with servings', () => {
    expect(scaleQuantity(100, 2, 4)).toBe(200);
    expect(scaleQuantity(100, 2, 1)).toBe(50);
    expect(scaleQuantity(100, 2, 2)).toBe(100);
  });

  it('guards against a zero base', () => {
    expect(scaleQuantity(100, 0, 4)).toBe(0);
  });
});

describe('estimateRecipeCost', () => {
  it('prices the proportional share of each ingredient', () => {
    expect(estimateRecipeCost(recipe(), 2, tesco, CATALOG.ingredients)).toBe(0.19);
  });

  it('doubles when the servings double', () => {
    const single = estimateRecipeCost(recipe(), 2, tesco, CATALOG.ingredients);
    const double = estimateRecipeCost(recipe(), 4, tesco, CATALOG.ingredients);
    expect(double).toBeCloseTo(single * 2, 2);
  });

  it('is cheaper at a budget retailer', () => {
    const real = CATALOG.recipes[0]!;
    expect(estimateRecipeCost(real, 2, aldi, CATALOG.ingredients)).toBeLessThan(
      estimateRecipeCost(real, 2, waitrose, CATALOG.ingredients)
    );
  });

  it('skips ingredients that are missing from the catalog', () => {
    const broken = recipe({
      ingredients: [
        { ingredientId: 'basmati', quantity: 100 },
        { ingredientId: 'does-not-exist', quantity: 500 },
      ],
    });
    expect(estimateRecipeCost(broken, 2, tesco, CATALOG.ingredients)).toBe(0.19);
  });

  it('prices every real recipe above zero', () => {
    for (const real of CATALOG.recipes) {
      expect(estimateRecipeCost(real, 2, tesco, CATALOG.ingredients)).toBeGreaterThan(0);
    }
  });
});

describe('estimateCostPerServing', () => {
  it('divides the total by the servings', () => {
    expect(estimateCostPerServing(recipe(), 2, tesco, CATALOG.ingredients)).toBe(0.1);
  });

  it('returns zero for a nonsensical serving count', () => {
    expect(estimateCostPerServing(recipe(), 0, tesco, CATALOG.ingredients)).toBe(0);
  });
});
