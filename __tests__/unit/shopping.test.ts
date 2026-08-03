import { CATALOG } from '@/data/catalog';
import { INGREDIENTS } from '@/data/ingredients';
import { resolveSupermarket } from '@/data/supermarkets';
import { roundMoney } from '@/domain/pricing';
import { buildShoppingList, recipeTitlesFor, shoppingListTotal } from '@/domain/shopping';
import type { Catalog, Recipe, WeekPlan } from '@/domain/types';

const mercadona = resolveSupermarket('mercadona');
const aldi = resolveSupermarket('aldi');
const corteIngles = resolveSupermarket('corte-ingles');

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
    // 200 g de una bolsa de 1 kg de arroz siguen obligando a comprar la bolsa.
    const catalog = fixtureCatalog([testRecipe('a', [['basmati', 200]])]);
    const list = buildShoppingList(planOf(['a']), catalog, mercadona);
    const line = list.aisles.flatMap((aisle) => aisle.lines)[0]!;
    expect(line.requiredQuantity).toBe(200);
    expect(line.packs).toBe(1);
    expect(line.lineCost).toBe(2.4);
  });

  it('buys a second pack once the first is exceeded', () => {
    const catalog = fixtureCatalog([testRecipe('a', [['basmati', 1001]])]);
    const line = buildShoppingList(planOf(['a']), catalog, mercadona).aisles.flatMap((a) => a.lines)[0]!;
    expect(line.packs).toBe(2);
    expect(line.lineCost).toBe(4.8);
  });

  it('does not buy a spare pack for floating point dust', () => {
    // 400 g de tomate troceado repartidos entre dos comidas siguen siendo una lata.
    const catalog = fixtureCatalog([
      testRecipe('a', [['chopped-tomato', 133.333]]),
      testRecipe('b', [['chopped-tomato', 266.667]]),
    ]);
    const line = buildShoppingList(planOf(['a', 'b']), catalog, mercadona).aisles.flatMap(
      (a) => a.lines
    )[0]!;
    expect(line.packs).toBe(1);
  });

  it('pools an ingredient across meals so they share a pack', () => {
    const catalog = fixtureCatalog([
      testRecipe('a', [['basmati', 300]]),
      testRecipe('b', [['basmati', 300]]),
    ]);
    const list = buildShoppingList(planOf(['a', 'b']), catalog, mercadona);
    const line = list.aisles.flatMap((aisle) => aisle.lines)[0]!;
    expect(line.requiredQuantity).toBe(600);
    expect(line.packs).toBe(1);
    expect(line.recipeIds).toEqual(['a', 'b']);
    expect(list.total).toBe(2.4);
  });

  it('scales quantities with the servings on each meal', () => {
    const catalog = fixtureCatalog([testRecipe('a', [['basmati', 200]])]);
    const list = buildShoppingList(planOf(['a'], 6), catalog, mercadona);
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
    const list = buildShoppingList(planOf(['a']), catalog, mercadona);
    const fruitVeg = list.aisles.find((aisle) => aisle.aisle === 'fruit-veg');
    expect(fruitVeg?.lines.map((line) => line.name)).toEqual(['Cebolla', 'Zanahoria']);
    expect(list.aisles.map((aisle) => aisle.aisle)).toContain('cupboard');
  });

  it('follows each retailer’s own aisle order', () => {
    const catalog = fixtureCatalog([
      testRecipe('a', [
        ['onion', 2],
        ['chicken-breast', 300],
      ]),
    ]);
    const mercadonaOrder = buildShoppingList(planOf(['a']), catalog, mercadona).aisles.map(
      (a) => a.aisle
    );
    const corteInglesOrder = buildShoppingList(planOf(['a']), catalog, corteIngles).aisles.map(
      (a) => a.aisle
    );
    expect(mercadonaOrder).toEqual(['fruit-veg', 'meat-fish']);
    expect(corteInglesOrder).toEqual(['fruit-veg', 'meat-fish']);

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
    const list = buildShoppingList(planOf(['a']), catalog, mercadona);
    const subtotalSum = roundMoney(list.aisles.reduce((sum, aisle) => sum + aisle.subtotal, 0));
    expect(list.total).toBe(subtotalSum);
    expect(list.itemCount).toBe(2);
  });

  it('is cheaper at a budget retailer than a premium one', () => {
    const plan = planOf(CATALOG.recipes.slice(0, 5).map((recipe) => recipe.id));
    expect(shoppingListTotal(plan, CATALOG, aldi)).toBeLessThan(
      shoppingListTotal(plan, CATALOG, corteIngles)
    );
  });

  it('returns an empty list for an empty plan', () => {
    const list = buildShoppingList(planOf([]), CATALOG, mercadona);
    expect(list.aisles).toEqual([]);
    expect(list.total).toBe(0);
    expect(list.itemCount).toBe(0);
  });

  it('ignores meals whose recipe no longer exists', () => {
    const plan: WeekPlan = {
      weekStart: '2026-08-03',
      meals: [{ dayIndex: 0, recipeId: 'deleted-recipe', servings: 2 }],
    };
    expect(buildShoppingList(plan, CATALOG, mercadona).itemCount).toBe(0);
  });

  it('prices a real week above zero and lists every ingredient once', () => {
    const plan = planOf(CATALOG.recipes.slice(0, 5).map((recipe) => recipe.id));
    const list = buildShoppingList(plan, CATALOG, mercadona);
    const ids = list.aisles.flatMap((aisle) => aisle.lines).map((line) => line.ingredientId);
    expect(list.total).toBeGreaterThan(0);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe('recipeTitlesFor', () => {
  it('names the recipes a line came from', () => {
    const plan = planOf(['beef-chilli', 'veggie-chilli']);
    const list = buildShoppingList(plan, CATALOG, mercadona);
    const kidneyBeans = list.aisles
      .flatMap((aisle) => aisle.lines)
      .find((line) => line.ingredientId === 'kidney-bean');
    expect(kidneyBeans).toBeDefined();
    expect(recipeTitlesFor(kidneyBeans!, CATALOG).sort()).toEqual([
      'Chili de ternera ahumado',
      'Chili vegano de tres alubias',
    ]);
  });

  it('drops ids with no matching recipe', () => {
    const line = {
      ingredientId: 'onion',
      name: 'Cebolla',
      aisle: 'fruit-veg' as const,
      unit: 'unit' as const,
      requiredQuantity: 1,
      packs: 1,
      packSize: 3,
      lineCost: 1.1,
      recipeIds: ['nope'],
    };
    expect(recipeTitlesFor(line, CATALOG)).toEqual([]);
  });
});
