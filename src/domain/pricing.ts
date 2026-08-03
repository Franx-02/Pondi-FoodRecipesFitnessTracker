import type { Catalog, Ingredient, Recipe, Supermarket } from '@/domain/types';

/** Money is kept in euros and rounded to the cent at every boundary. */
export function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

/** Spanish convention: comma decimal, symbol after the amount. */
export function formatMoney(value: number): string {
  return `${roundMoney(value).toFixed(2).replace('.', ',')} €`;
}

export function packPriceAt(ingredient: Ingredient, supermarket: Supermarket): number {
  return roundMoney(ingredient.packPrice * supermarket.priceIndex);
}

/** Price of a single unit (1g, 1ml, 1 clove...) at the chosen retailer. */
export function unitPriceAt(ingredient: Ingredient, supermarket: Supermarket): number {
  if (ingredient.packSize <= 0) return 0;
  return (ingredient.packPrice * supermarket.priceIndex) / ingredient.packSize;
}

export function scaleQuantity(quantity: number, baseServings: number, servings: number): number {
  if (baseServings <= 0) return 0;
  return (quantity * servings) / baseServings;
}

/**
 * What the recipe is "worth" — the proportional value of the ingredients it
 * uses. This is the per-recipe figure shown on cards and detail screens.
 *
 * It is deliberately *not* the same as the shopping list total, which rounds up
 * to whole packs and shares those packs between meals. A recipe using 2 cloves
 * of garlic costs its share of the head here, but the shop still buys a head.
 */
export function estimateRecipeCost(
  recipe: Recipe,
  servings: number,
  supermarket: Supermarket,
  ingredients: Catalog['ingredients']
): number {
  let total = 0;
  for (const line of recipe.ingredients) {
    const ingredient = ingredients[line.ingredientId];
    if (!ingredient) continue;
    const quantity = scaleQuantity(line.quantity, recipe.baseServings, servings);
    total += quantity * unitPriceAt(ingredient, supermarket);
  }
  return roundMoney(total);
}

export function estimateCostPerServing(
  recipe: Recipe,
  servings: number,
  supermarket: Supermarket,
  ingredients: Catalog['ingredients']
): number {
  if (servings <= 0) return 0;
  return roundMoney(estimateRecipeCost(recipe, servings, supermarket, ingredients) / servings);
}
