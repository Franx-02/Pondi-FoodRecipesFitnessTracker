import { CATALOG } from '@/data/catalog';
import { COMMON_DISLIKES, INGREDIENTS, INGREDIENT_LIST } from '@/data/ingredients';
import { RECIPES } from '@/data/recipes';
import { AISLE_LABELS, SUPERMARKETS } from '@/data/supermarkets';
import { DIET_OPTIONS } from '@/domain/preferences';

/**
 * The catalog is hand-authored data, so these act as the schema: a typo in an
 * ingredient id or a mislabelled vegan recipe fails here rather than shipping.
 */
describe('ingredient catalog', () => {
  it('has unique ids', () => {
    const ids = INGREDIENT_LIST.map((ingredient) => ingredient.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('gives every ingredient a positive pack size and price', () => {
    for (const ingredient of INGREDIENT_LIST) {
      expect(ingredient.packSize).toBeGreaterThan(0);
      expect(ingredient.packPrice).toBeGreaterThan(0);
    }
  });

  it('assigns every ingredient a known aisle', () => {
    for (const ingredient of INGREDIENT_LIST) {
      expect(AISLE_LABELS[ingredient.aisle]).toBeDefined();
    }
  });

  it('lists at least one diet for every ingredient', () => {
    for (const ingredient of INGREDIENT_LIST) {
      expect(ingredient.diets.length).toBeGreaterThan(0);
      // Omnivores can eat anything in the catalog.
      expect(ingredient.diets).toContain('omnivore');
    }
  });

  it('only offers real ingredients as common dislikes', () => {
    for (const id of COMMON_DISLIKES) {
      expect(INGREDIENTS[id]).toBeDefined();
    }
  });
});

describe('recipe catalog', () => {
  it('has unique ids', () => {
    const ids = RECIPES.map((recipe) => recipe.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('references only ingredients that exist, in positive amounts', () => {
    for (const recipe of RECIPES) {
      expect(recipe.ingredients.length).toBeGreaterThan(0);
      for (const line of recipe.ingredients) {
        expect(INGREDIENTS[line.ingredientId]).toBeDefined();
        expect(line.quantity).toBeGreaterThan(0);
      }
    }
  });

  it('gives every recipe method steps and sane timings', () => {
    for (const recipe of RECIPES) {
      expect(recipe.steps.length).toBeGreaterThanOrEqual(3);
      expect(recipe.baseServings).toBeGreaterThan(0);
      expect(recipe.cookMinutes).toBeGreaterThan(0);
      expect(recipe.prepMinutes).toBeGreaterThan(0);
      expect(recipe.appliances.length).toBeGreaterThan(0);
    }
  });

  it('gives every recipe plausible nutrition', () => {
    for (const recipe of RECIPES) {
      const { calories, protein, carbs, fat, fibre } = recipe.nutritionPerServing;
      expect(calories).toBeGreaterThan(200);
      expect(calories).toBeLessThan(1500);
      for (const macro of [protein, carbs, fat, fibre]) {
        expect(macro).toBeGreaterThanOrEqual(0);
      }
    }
  });

  it('derives diets so a recipe is never suitable for a diet its ingredients break', () => {
    for (const recipe of RECIPES) {
      for (const diet of recipe.diets) {
        for (const line of recipe.ingredients) {
          expect(INGREDIENTS[line.ingredientId]?.diets).toContain(diet);
        }
      }
    }
  });

  it('marks vegan recipes only when every ingredient is plant-based', () => {
    const vegan = RECIPES.filter((recipe) => recipe.diets.includes('vegan'));
    expect(vegan.length).toBeGreaterThan(0);
    for (const recipe of vegan) {
      for (const line of recipe.ingredients) {
        expect(INGREDIENTS[line.ingredientId]?.diets).toContain('vegan');
      }
    }
  });

  it('derives allergens as the union of its ingredients', () => {
    for (const recipe of RECIPES) {
      const expected = new Set(
        recipe.ingredients.flatMap((line) => INGREDIENTS[line.ingredientId]?.allergens ?? [])
      );
      expect(new Set(recipe.allergens)).toEqual(expected);
    }
  });

  it('offers enough choice for every diet to fill a week', () => {
    for (const option of DIET_OPTIONS) {
      const matching = RECIPES.filter((recipe) => recipe.diets.includes(option.id));
      expect(matching.length).toBeGreaterThanOrEqual(7);
    }
  });

  it('covers every appliance a household might own', () => {
    for (const appliance of ['hob', 'oven', 'air-fryer', 'slow-cooker'] as const) {
      expect(RECIPES.some((recipe) => recipe.appliances.includes(appliance))).toBe(true);
    }
  });
});

describe('supermarkets', () => {
  it('orders every aisle exactly once per retailer', () => {
    const aisleCount = Object.keys(AISLE_LABELS).length;
    for (const supermarket of SUPERMARKETS) {
      expect(new Set(supermarket.aisleOrder).size).toBe(aisleCount);
      expect(supermarket.priceIndex).toBeGreaterThan(0);
    }
  });

  it('is exposed through the catalog', () => {
    expect(CATALOG.recipes).toBe(RECIPES);
    expect(CATALOG.supermarkets).toBe(SUPERMARKETS);
  });
});
