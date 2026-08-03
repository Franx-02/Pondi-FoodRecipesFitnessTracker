import { DEFAULT_SUPERMARKET_ID } from '@/data/supermarkets';
import { ALLERGEN_OPTIONS, APPLIANCE_OPTIONS, DIET_OPTIONS } from '@/domain/labels';
import { clampDinners, clampServings } from '@/domain/planner';
import type { Preferences } from '@/domain/types';

// Re-exported so screens can keep importing options and labels from one place.
export {
  ALLERGEN_OPTIONS,
  allergenLabel,
  APPLIANCE_OPTIONS,
  applianceLabel,
  CUISINE_LABELS,
  cuisineLabel,
  DIET_OPTIONS,
  dietLabel,
  HOUSEHOLD_OPTIONS,
} from '@/domain/labels';

export const DEFAULT_PREFERENCES: Preferences = {
  diet: 'omnivore',
  dislikedIngredientIds: [],
  avoidedAllergens: [],
  appliances: ['hob', 'oven'],
  householdSize: 2,
  weeklyBudget: 50,
  supermarketId: DEFAULT_SUPERMARKET_ID,
  dinnersPerWeek: 5,
  maxCookMinutes: 0,
};

/**
 * Coerces anything that came out of storage back into a usable Preferences
 * object. Persisted state outlives app versions, so this never throws — it
 * repairs instead.
 */
export function normalizePreferences(input: Partial<Preferences> | null | undefined): Preferences {
  const source = input ?? {};
  const validDiets = DIET_OPTIONS.map((option) => option.id);
  const validAppliances = APPLIANCE_OPTIONS.map((option) => option.id);
  const validAllergens = ALLERGEN_OPTIONS.map((option) => option.id);

  const appliances = Array.isArray(source.appliances)
    ? source.appliances.filter((id) => validAppliances.includes(id))
    : DEFAULT_PREFERENCES.appliances;

  return {
    diet: source.diet && validDiets.includes(source.diet) ? source.diet : DEFAULT_PREFERENCES.diet,
    dislikedIngredientIds: Array.isArray(source.dislikedIngredientIds)
      ? [...new Set(source.dislikedIngredientIds.filter((id) => typeof id === 'string'))]
      : [],
    avoidedAllergens: Array.isArray(source.avoidedAllergens)
      ? [...new Set(source.avoidedAllergens.filter((id) => validAllergens.includes(id)))]
      : [],
    // An empty appliance list would make every recipe ineligible, so fall back.
    appliances: appliances.length > 0 ? appliances : DEFAULT_PREFERENCES.appliances,
    // A non-numeric stored value falls back to the default rather than being
    // clamped to the bottom of the range, which would silently say "1 person".
    householdSize: Number.isFinite(Number(source.householdSize))
      ? clampServings(Number(source.householdSize))
      : DEFAULT_PREFERENCES.householdSize,
    weeklyBudget:
      Number.isFinite(source.weeklyBudget) && Number(source.weeklyBudget) > 0
        ? Number(source.weeklyBudget)
        : DEFAULT_PREFERENCES.weeklyBudget,
    supermarketId:
      typeof source.supermarketId === 'string' && source.supermarketId.length > 0
        ? source.supermarketId
        : DEFAULT_PREFERENCES.supermarketId,
    dinnersPerWeek:
      source.dinnersPerWeek !== null && Number.isFinite(Number(source.dinnersPerWeek))
        ? clampDinners(Number(source.dinnersPerWeek))
        : DEFAULT_PREFERENCES.dinnersPerWeek,
    maxCookMinutes:
      Number.isFinite(source.maxCookMinutes) && Number(source.maxCookMinutes) >= 0
        ? Number(source.maxCookMinutes)
        : DEFAULT_PREFERENCES.maxCookMinutes,
  };
}
