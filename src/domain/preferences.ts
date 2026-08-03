import { DEFAULT_SUPERMARKET_ID } from '@/data/supermarkets';
import { clampDinners, clampServings } from '@/domain/planner';
import type { AllergenId, ApplianceId, DietId, Preferences } from '@/domain/types';

export const DIET_OPTIONS: { id: DietId; label: string; blurb: string; emoji: string }[] = [
  { id: 'omnivore', label: 'Everything', blurb: 'No restrictions', emoji: '🍽️' },
  { id: 'pescatarian', label: 'Pescatarian', blurb: 'Fish, no meat', emoji: '🐟' },
  { id: 'vegetarian', label: 'Vegetarian', blurb: 'No meat or fish', emoji: '🥕' },
  { id: 'vegan', label: 'Vegan', blurb: 'Fully plant-based', emoji: '🌱' },
];

export const APPLIANCE_OPTIONS: { id: ApplianceId; label: string; emoji: string }[] = [
  { id: 'hob', label: 'Hob', emoji: '🔥' },
  { id: 'oven', label: 'Oven', emoji: '🔲' },
  { id: 'air-fryer', label: 'Air fryer', emoji: '🌀' },
  { id: 'slow-cooker', label: 'Slow cooker', emoji: '🍲' },
  { id: 'microwave', label: 'Microwave', emoji: '📻' },
];

export const ALLERGEN_OPTIONS: { id: AllergenId; label: string }[] = [
  { id: 'gluten', label: 'Gluten' },
  { id: 'dairy', label: 'Dairy' },
  { id: 'nuts', label: 'Nuts' },
  { id: 'egg', label: 'Egg' },
  { id: 'soy', label: 'Soy' },
  { id: 'shellfish', label: 'Shellfish' },
];

export const HOUSEHOLD_OPTIONS = [1, 2, 4, 6];

export const DEFAULT_PREFERENCES: Preferences = {
  diet: 'omnivore',
  dislikedIngredientIds: [],
  avoidedAllergens: [],
  appliances: ['hob', 'oven'],
  householdSize: 2,
  weeklyBudget: 45,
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
    diet:
      source.diet && validDiets.includes(source.diet) ? source.diet : DEFAULT_PREFERENCES.diet,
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

export function dietLabel(diet: DietId): string {
  return DIET_OPTIONS.find((option) => option.id === diet)?.label ?? diet;
}

export function applianceLabel(appliance: ApplianceId): string {
  return APPLIANCE_OPTIONS.find((option) => option.id === appliance)?.label ?? appliance;
}
