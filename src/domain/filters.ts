import { allergenLabel, dietLabel } from '@/domain/labels';
import type { AllergenId, Catalog, Preferences, Recipe } from '@/domain/types';

export type IneligibleReason =
  | { kind: 'diet'; diet: Preferences['diet'] }
  | { kind: 'allergen'; allergen: AllergenId }
  | { kind: 'disliked'; ingredientId: string; name: string }
  | { kind: 'appliance' }
  | { kind: 'too-slow'; cookMinutes: number; limit: number };

/**
 * Every reason a recipe cannot appear in this household's plan. Returning the
 * full list (rather than a boolean) lets Discover explain *why* something was
 * filtered out instead of silently hiding it.
 */
export function ineligibilityReasons(
  recipe: Recipe,
  prefs: Preferences,
  ingredients: Catalog['ingredients']
): IneligibleReason[] {
  const reasons: IneligibleReason[] = [];

  if (!recipe.diets.includes(prefs.diet)) {
    reasons.push({ kind: 'diet', diet: prefs.diet });
  }

  for (const allergen of prefs.avoidedAllergens) {
    if (recipe.allergens.includes(allergen)) {
      reasons.push({ kind: 'allergen', allergen });
    }
  }

  for (const line of recipe.ingredients) {
    if (prefs.dislikedIngredientIds.includes(line.ingredientId)) {
      reasons.push({
        kind: 'disliked',
        ingredientId: line.ingredientId,
        name: ingredients[line.ingredientId]?.name ?? line.ingredientId,
      });
    }
  }

  if (!recipe.appliances.some((appliance) => prefs.appliances.includes(appliance))) {
    reasons.push({ kind: 'appliance' });
  }

  const activeMinutes = recipe.cookMinutes;
  if (prefs.maxCookMinutes > 0 && activeMinutes > prefs.maxCookMinutes) {
    reasons.push({ kind: 'too-slow', cookMinutes: activeMinutes, limit: prefs.maxCookMinutes });
  }

  return reasons;
}

export function isEligible(
  recipe: Recipe,
  prefs: Preferences,
  ingredients: Catalog['ingredients']
): boolean {
  return ineligibilityReasons(recipe, prefs, ingredients).length === 0;
}

export function eligibleRecipes(catalog: Catalog, prefs: Preferences): Recipe[] {
  return catalog.recipes.filter((recipe) => isEligible(recipe, prefs, catalog.ingredients));
}

export function describeReason(reason: IneligibleReason): string {
  switch (reason.kind) {
    case 'diet':
      return `No es apta para la dieta ${dietLabel(reason.diet).toLowerCase()}`;
    case 'allergen':
      return `Contiene ${allergenLabel(reason.allergen).toLowerCase()}`;
    case 'disliked':
      return `Lleva ${reason.name.toLowerCase()}`;
    case 'appliance':
      return 'Necesita un electrodoméstico que no tienes';
    case 'too-slow':
      return `Tarda ${reason.cookMinutes} min, por encima de tu límite de ${reason.limit} min`;
  }
}
