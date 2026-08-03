import { AISLE_LABELS } from '@/data/supermarkets';
import { roundMoney, scaleQuantity } from '@/domain/pricing';
import type {
  AisleId,
  Catalog,
  ShoppingAisle,
  ShoppingLine,
  ShoppingList,
  Supermarket,
  WeekPlan,
} from '@/domain/types';

interface Accumulator {
  requiredQuantity: number;
  recipeIds: Set<string>;
}

/**
 * Turns a week's meals into an aisle-ordered shop.
 *
 * Quantities are pooled across every meal first, *then* rounded up to whole
 * packs — so two recipes each needing half a tin buy one tin between them,
 * which is what makes the total match a real receipt.
 */
export function buildShoppingList(
  plan: WeekPlan,
  catalog: Catalog,
  supermarket: Supermarket
): ShoppingList {
  const totals = new Map<string, Accumulator>();

  for (const meal of plan.meals) {
    const recipe = catalog.recipes.find((r) => r.id === meal.recipeId);
    if (!recipe) continue;

    for (const line of recipe.ingredients) {
      const quantity = scaleQuantity(line.quantity, recipe.baseServings, meal.servings);
      const existing = totals.get(line.ingredientId);
      if (existing) {
        existing.requiredQuantity += quantity;
        existing.recipeIds.add(recipe.id);
      } else {
        totals.set(line.ingredientId, {
          requiredQuantity: quantity,
          recipeIds: new Set([recipe.id]),
        });
      }
    }
  }

  const byAisle = new Map<AisleId, ShoppingLine[]>();
  let total = 0;

  for (const [ingredientId, acc] of totals) {
    const ingredient = catalog.ingredients[ingredientId];
    if (!ingredient || acc.requiredQuantity <= 0) continue;

    const packs = Math.max(1, Math.ceil(roundToTolerance(acc.requiredQuantity / ingredient.packSize)));
    const lineCost = roundMoney(packs * ingredient.packPrice * supermarket.priceIndex);
    total += lineCost;

    const shoppingLine: ShoppingLine = {
      ingredientId,
      name: ingredient.name,
      aisle: ingredient.aisle,
      unit: ingredient.unit,
      requiredQuantity: Math.round(acc.requiredQuantity * 100) / 100,
      packs,
      packSize: ingredient.packSize,
      lineCost,
      recipeIds: [...acc.recipeIds].sort(),
    };

    const bucket = byAisle.get(ingredient.aisle);
    if (bucket) bucket.push(shoppingLine);
    else byAisle.set(ingredient.aisle, [shoppingLine]);
  }

  const aisles: ShoppingAisle[] = [];
  for (const aisleId of supermarket.aisleOrder) {
    const lines = byAisle.get(aisleId);
    if (!lines || lines.length === 0) continue;
    lines.sort((a, b) => a.name.localeCompare(b.name));
    aisles.push({
      aisle: aisleId,
      label: AISLE_LABELS[aisleId],
      lines,
      subtotal: roundMoney(lines.reduce((sum, line) => sum + line.lineCost, 0)),
    });
  }

  return {
    aisles,
    total: roundMoney(total),
    itemCount: aisles.reduce((count, aisle) => count + aisle.lines.length, 0),
  };
}

/**
 * Scaling quantities by servings means an exact 400g of a 400g tin can come out
 * as 400.00000000000006g and buy a second tin. This snaps to the whole pack
 * only when the gap is float representation error — a genuine 1g over still
 * costs another pack.
 */
const FLOAT_TOLERANCE = 1e-9;

function roundToTolerance(packs: number): number {
  const nearest = Math.round(packs);
  return Math.abs(packs - nearest) < FLOAT_TOLERANCE ? nearest : packs;
}

export function shoppingListTotal(
  plan: WeekPlan,
  catalog: Catalog,
  supermarket: Supermarket
): number {
  return buildShoppingList(plan, catalog, supermarket).total;
}

/** Every recipe title a shopping line came from, for the "used in" hint. */
export function recipeTitlesFor(line: ShoppingLine, catalog: Catalog): string[] {
  return line.recipeIds
    .map((id) => catalog.recipes.find((r) => r.id === id)?.title)
    .filter((title): title is string => Boolean(title));
}
