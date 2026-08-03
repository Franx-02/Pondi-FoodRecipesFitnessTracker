import { CATALOG } from '@/data/catalog';
import { INGREDIENTS } from '@/data/ingredients';
import { resolveSupermarket } from '@/data/supermarkets';
import { roundMoney } from '@/domain/pricing';
import { buildShoppingList, recipeTitlesFor, shoppingListTotal } from '@/domain/shopping';
import type { Catalog, Recipe, WeekPlan } from '@/domain/types';

const tesco = resolveSupermarket('tesco');
const aldi = resolveSupermarket('aldi');
const waitrose = resolveSupermarket('waitrose');

function testRecipe(id: string, ingredients: [string, number][]): Recipe {
  return {
    id,
    title: `Recipe ${id}`,
    summary: '',
    cuisine: 'british',
    proteinFamily: 'grain',
    diets: ['omnivore'],
    allergens: [],
    appliances: ['hob'],
    baseServings: 2,
    prepMinutes: 5,
    cookMinutes: 10,
    ingredients: ingredients.map(([ingredientId, quantity]) => ({ ingredientId, quantity })),
    steps: ['a', 'b', 'c'],
    nutritionPerServing: { calories: 400, protein: 20, carbs: 40, fat: 10, fibre: 5 },
    emoji: '🍽️',
    accent: '#000000',
  };
}

/** A miniature catalog keeps the arithmetic in these tests checkable by hand. */
function fixtureCatalog(recipes: Recipe[]): Catalog {
  return { recipes, ingredients: INGREDIENTS, supermarkets: CATALOG.supermarkets };
}

function planOf(recipeIds: string[], servings = 2): WeekPlan {
  return {
    weekStart: '2026-08-03',
    meals: recipeIds.map((recipeId, dayIndex) => ({ dayIndex, recipeId, servings })),
  };
}

describe('buildShoppingList', () => {
  it('rounds a part-pack up to one whole pack', () => {
    // 200g of a 1000g bag of rice still means buying the bag.
    const catalog = fixtureCatalog([testRecipe('a', [['basmati', 200]])]);
    const list = buildShoppingList(planOf(['a']), catalog, tesco);
    const line = list.aisles.flatMap((aisle) => aisle.lines)[0]!;
    expect(line.requiredQuantity).toBe(200);
    expect(line.packs).toBe(1);
    expect(line.lineCost).toBe(1.9);
  });

  it('buys a second pack once the first is exceeded', () => {
    const catalog = fixtureCatalog([testRecipe('a', [['basmati', 1001]])]);
    const line = buildShoppingList(planOf(['a']), catalog, tesco).aisles.flatMap((a) => a.lines)[0]!;
    expect(line.packs).toBe(2);
    expect(line.lineCost).toBe(3.8);
  });

  it('does not buy a spare pack for floating point dust', () => {
    // 400g of chopped tomatoes split across two meals must stay at one tin.
    const catalog = fixtureCatalog([
      testRecipe('a', [['chopped-tomato', 133.333]]),
      testRecipe('b', [['chopped-tomato', 266.667]]),
    ]);
    const line = buildShoppingList(planOf(['a', 'b']), catalog, tesco).aisles.flatMap(
      (a) => a.lines
    )[0]!;
    expect(line.packs).toBe(1);
  });

  it('pools an ingredient across meals so they share a pack', () => {
    const catalog = fixtureCatalog([
      testRecipe('a', [['basmati', 300]]),
      testRecipe('b', [['basmati', 300]]),
    ]);
    const list = buildShoppingList(planOf(['a', 'b']), catalog, tesco);
    const line = list.aisles.flatMap((aisle) => aisle.lines)[0]!;
    expect(line.requiredQuantity).toBe(600);
    expect(line.packs).toBe(1);
    expect(line.recipeIds).toEqual(['a', 'b']);
    expect(list.total).toBe(1.9);
  });

  it('scales quantities with the servings on each meal', () => {
    const catalog = fixtureCatalog([testRecipe('a', [['basmati', 200]])]);
    const list = buildShoppingList(planOf(['a'], 6), catalog, tesco);
    const line = list.aisles.flatMap((aisle) => aisle.lines)[0]!;
    // Base recipe serves 2, so 6 servings is triple.
    expect(line.requiredQuantity).toBe(600);
  });

  it('groups lines under their aisle and sorts them by name', () => {
    const catalog = fixtureCatalog([
      testRecipe('a', [
        ['onion', 2],
        ['carrot', 2],
        ['basmati', 200],
      ]),
    ]);
    const list = buildShoppingList(planOf(['a']), catalog, tesco);
    const fruitVeg = list.aisles.find((aisle) => aisle.aisle === 'fruit-veg');
    expect(fruitVeg?.lines.map((line) => line.name)).toEqual(['Carrot', 'Onion']);
    expect(list.aisles.map((aisle) => aisle.aisle)).toContain('cupboard');
  });

  it('follows each retailer’s own aisle order', () => {
    const catalog = fixtureCatalog([
      testRecipe('a', [
        ['onion', 2],
        ['chicken-breast', 300],
      ]),
    ]);
    const tescoOrder = buildShoppingList(planOf(['a']), catalog, tesco).aisles.map((a) => a.aisle);
    const waitroseOrder = buildShoppingList(planOf(['a']), catalog, waitrose).aisles.map(
      (a) => a.aisle
    );
    expect(tescoOrder).toEqual(['fruit-veg', 'meat-fish']);
    expect(waitroseOrder).toEqual(['fruit-veg', 'meat-fish']);

    const aldiOrder = buildShoppingList(
      planOf(['a']),
      fixtureCatalog([testRecipe('a', [['onion', 2], ['cumin', 2]])]),
      aldi
    ).aisles.map((a) => a.aisle);
    expect(aldiOrder).toEqual(['fruit-veg', 'herbs-spices']);
  });

  it('totals the aisle subtotals', () => {
    const catalog = fixtureCatalog([
      testRecipe('a', [
        ['onion', 2],
        ['basmati', 200],
      ]),
    ]);
    const list = buildShoppingList(planOf(['a']), catalog, tesco);
    const subtotalSum = roundMoney(list.aisles.reduce((sum, aisle) => sum + aisle.subtotal, 0));
    expect(list.total).toBe(subtotalSum);
    expect(list.itemCount).toBe(2);
  });

  it('is cheaper at a budget retailer than a premium one', () => {
    const plan = planOf(CATALOG.recipes.slice(0, 5).map((recipe) => recipe.id));
    expect(shoppingListTotal(plan, CATALOG, aldi)).toBeLessThan(
      shoppingListTotal(plan, CATALOG, waitrose)
    );
  });

  it('returns an empty list for an empty plan', () => {
    const list = buildShoppingList(planOf([]), CATALOG, tesco);
    expect(list.aisles).toEqual([]);
    expect(list.total).toBe(0);
    expect(list.itemCount).toBe(0);
  });

  it('ignores meals whose recipe no longer exists', () => {
    const plan: WeekPlan = {
      weekStart: '2026-08-03',
      meals: [{ dayIndex: 0, recipeId: 'deleted-recipe', servings: 2 }],
    };
    expect(buildShoppingList(plan, CATALOG, tesco).itemCount).toBe(0);
  });

  it('prices a real week above zero and lists every ingredient once', () => {
    const plan = planOf(CATALOG.recipes.slice(0, 5).map((recipe) => recipe.id));
    const list = buildShoppingList(plan, CATALOG, tesco);
    const ids = list.aisles.flatMap((aisle) => aisle.lines).map((line) => line.ingredientId);
    expect(list.total).toBeGreaterThan(0);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe('recipeTitlesFor', () => {
  it('names the recipes a line came from', () => {
    const plan = planOf(['beef-chilli', 'veggie-chilli']);
    const list = buildShoppingList(plan, CATALOG, tesco);
    const kidneyBeans = list.aisles
      .flatMap((aisle) => aisle.lines)
      .find((line) => line.ingredientId === 'kidney-bean');
    expect(kidneyBeans).toBeDefined();
    expect(recipeTitlesFor(kidneyBeans!, CATALOG).sort()).toEqual([
      'Smoky beef chilli',
      'Three bean veggie chilli',
    ]);
  });

  it('drops ids with no matching recipe', () => {
    const line = {
      ingredientId: 'onion',
      name: 'Onion',
      aisle: 'fruit-veg' as const,
      unit: 'unit' as const,
      requiredQuantity: 1,
      packs: 1,
      packSize: 3,
      lineCost: 0.95,
      recipeIds: ['nope'],
    };
    expect(recipeTitlesFor(line, CATALOG)).toEqual([]);
  });
});
