import { CATALOG } from '@/data/catalog';
import { describeReason, eligibleRecipes, ineligibilityReasons, isEligible } from '@/domain/filters';
import { DEFAULT_PREFERENCES } from '@/domain/preferences';
import type { Preferences, Recipe } from '@/domain/types';

const ALL_APPLIANCES: Preferences['appliances'] = [
  'hob',
  'oven',
  'air-fryer',
  'slow-cooker',
  'microwave',
];

function prefs(overrides: Partial<Preferences> = {}): Preferences {
  return { ...DEFAULT_PREFERENCES, appliances: ALL_APPLIANCES, ...overrides };
}

function recipeById(id: string): Recipe {
  const found = CATALOG.recipes.find((r) => r.id === id);
  if (!found) throw new Error(`fixture recipe ${id} missing`);
  return found;
}

describe('diet filtering', () => {
  it('keeps a beef dish for omnivores and rejects it for vegetarians', () => {
    const beef = recipeById('beef-chilli');
    expect(isEligible(beef, prefs({ diet: 'omnivore' }), CATALOG.ingredients)).toBe(true);
    expect(isEligible(beef, prefs({ diet: 'vegetarian' }), CATALOG.ingredients)).toBe(false);
  });

  it('rejects fish for vegetarians but allows it for pescatarians', () => {
    const salmon = recipeById('teriyaki-salmon');
    expect(isEligible(salmon, prefs({ diet: 'pescatarian' }), CATALOG.ingredients)).toBe(true);
    expect(isEligible(salmon, prefs({ diet: 'vegetarian' }), CATALOG.ingredients)).toBe(false);
  });

  it('rejects a cheese dish for vegans', () => {
    const halloumi = recipeById('halloumi-traybake');
    expect(isEligible(halloumi, prefs({ diet: 'vegetarian' }), CATALOG.ingredients)).toBe(true);
    expect(isEligible(halloumi, prefs({ diet: 'vegan' }), CATALOG.ingredients)).toBe(false);
  });

  it('never returns a recipe that breaks the chosen diet', () => {
    for (const diet of ['omnivore', 'vegetarian', 'vegan', 'pescatarian'] as const) {
      for (const recipe of eligibleRecipes(CATALOG, prefs({ diet }))) {
        expect(recipe.diets).toContain(diet);
      }
    }
  });
});

describe('dislike filtering', () => {
  it('drops a recipe containing a disliked ingredient', () => {
    const risotto = recipeById('mushroom-risotto');
    expect(isEligible(risotto, prefs(), CATALOG.ingredients)).toBe(true);
    expect(
      isEligible(risotto, prefs({ dislikedIngredientIds: ['mushroom'] }), CATALOG.ingredients)
    ).toBe(false);
  });

  it('names the offending ingredient in the reason', () => {
    const reasons = ineligibilityReasons(
      recipeById('mushroom-risotto'),
      prefs({ dislikedIngredientIds: ['mushroom'] }),
      CATALOG.ingredients
    );
    expect(reasons).toContainEqual({
      kind: 'disliked',
      ingredientId: 'mushroom',
      name: 'Champiñones',
    });
  });

  it('excludes disliked ingredients across the whole pool', () => {
    const pool = eligibleRecipes(CATALOG, prefs({ dislikedIngredientIds: ['onion'] }));
    for (const recipe of pool) {
      expect(recipe.ingredients.map((line) => line.ingredientId)).not.toContain('onion');
    }
  });
});

describe('allergen filtering', () => {
  it('drops gluten recipes when gluten is avoided', () => {
    const pool = eligibleRecipes(CATALOG, prefs({ avoidedAllergens: ['gluten'] }));
    expect(pool.length).toBeGreaterThan(0);
    for (const recipe of pool) {
      expect(recipe.allergens).not.toContain('gluten');
    }
  });

  it('reports each avoided allergen the recipe contains', () => {
    const carbonara = recipeById('carbonara');
    const reasons = ineligibilityReasons(
      carbonara,
      prefs({ avoidedAllergens: ['gluten', 'dairy'] }),
      CATALOG.ingredients
    );
    expect(reasons).toContainEqual({ kind: 'allergen', allergen: 'gluten' });
    expect(reasons).toContainEqual({ kind: 'allergen', allergen: 'dairy' });
  });
});

describe('appliance filtering', () => {
  it('keeps a recipe when the household owns any one of its appliances', () => {
    const traybake = recipeById('halloumi-traybake'); // oven or air fryer
    expect(isEligible(traybake, prefs({ appliances: ['air-fryer'] }), CATALOG.ingredients)).toBe(true);
    expect(isEligible(traybake, prefs({ appliances: ['hob'] }), CATALOG.ingredients)).toBe(false);
  });

  it('returns an empty pool when nothing can be cooked', () => {
    expect(eligibleRecipes(CATALOG, prefs({ appliances: ['microwave'] }))).toHaveLength(0);
  });
});

describe('cook time filtering', () => {
  it('ignores the limit when it is zero', () => {
    const stew = recipeById('slow-cooker-beef-stew');
    expect(isEligible(stew, prefs({ maxCookMinutes: 0 }), CATALOG.ingredients)).toBe(true);
  });

  it('drops anything slower than the limit', () => {
    const stew = recipeById('slow-cooker-beef-stew');
    expect(isEligible(stew, prefs({ maxCookMinutes: 40 }), CATALOG.ingredients)).toBe(false);
    for (const recipe of eligibleRecipes(CATALOG, prefs({ maxCookMinutes: 30 }))) {
      expect(recipe.cookMinutes).toBeLessThanOrEqual(30);
    }
  });
});

describe('reasons', () => {
  it('collects every independent reason at once', () => {
    const reasons = ineligibilityReasons(
      recipeById('carbonara'),
      prefs({ diet: 'vegan', avoidedAllergens: ['gluten'], appliances: ['slow-cooker'] }),
      CATALOG.ingredients
    );
    const kinds = reasons.map((reason) => reason.kind);
    expect(kinds).toContain('diet');
    expect(kinds).toContain('allergen');
    expect(kinds).toContain('appliance');
  });

  it('is empty for a recipe that fits', () => {
    expect(ineligibilityReasons(recipeById('carbonara'), prefs(), CATALOG.ingredients)).toEqual([]);
  });

  it('describes reasons in Spanish', () => {
    const reasons = ineligibilityReasons(
      recipeById('mushroom-risotto'),
      prefs({ diet: 'vegan', dislikedIngredientIds: ['mushroom'] }),
      CATALOG.ingredients
    );
    const described = reasons.map(describeReason);
    expect(described).toContain('No es apta para la dieta vegana');
    expect(described).toContain('Lleva champiñones');
  });

  it('describes every reason as readable text', () => {
    const reasons = ineligibilityReasons(
      recipeById('slow-cooker-beef-stew'),
      prefs({ diet: 'vegan', maxCookMinutes: 20, appliances: ['hob'], dislikedIngredientIds: ['carrot'] }),
      CATALOG.ingredients
    );
    expect(reasons.length).toBeGreaterThan(0);
    for (const reason of reasons) {
      expect(describeReason(reason).length).toBeGreaterThan(0);
    }
  });
});
