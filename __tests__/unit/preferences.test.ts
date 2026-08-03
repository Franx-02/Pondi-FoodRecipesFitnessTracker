import { DEFAULT_SUPERMARKET_ID, findSupermarket, resolveSupermarket } from '@/data/supermarkets';
import {
  allergenLabel,
  applianceLabel,
  cuisineLabel,
  DEFAULT_PREFERENCES,
  dietLabel,
  normalizePreferences,
} from '@/domain/preferences';

describe('normalizePreferences', () => {
  it('returns the defaults for null or undefined', () => {
    expect(normalizePreferences(null)).toEqual(DEFAULT_PREFERENCES);
    expect(normalizePreferences(undefined)).toEqual(DEFAULT_PREFERENCES);
    expect(normalizePreferences({})).toEqual(DEFAULT_PREFERENCES);
  });

  it('keeps valid values', () => {
    const input = {
      diet: 'vegan' as const,
      dislikedIngredientIds: ['mushroom'],
      avoidedAllergens: ['nuts' as const],
      appliances: ['air-fryer' as const],
      householdSize: 4,
      weeklyBudget: 80,
      supermarketId: 'aldi',
      dinnersPerWeek: 6,
      maxCookMinutes: 30,
    };
    expect(normalizePreferences(input)).toEqual(input);
  });

  it('falls back on an unknown diet', () => {
    expect(normalizePreferences({ diet: 'carnivore' as never }).diet).toBe(DEFAULT_PREFERENCES.diet);
  });

  it('drops appliances and allergens it does not recognise', () => {
    const result = normalizePreferences({
      appliances: ['oven', 'teleporter' as never],
      avoidedAllergens: ['dairy', 'kryptonite' as never],
    });
    expect(result.appliances).toEqual(['oven']);
    expect(result.avoidedAllergens).toEqual(['dairy']);
  });

  it('never leaves the household with no appliances', () => {
    expect(normalizePreferences({ appliances: [] }).appliances).toEqual(
      DEFAULT_PREFERENCES.appliances
    );
    expect(normalizePreferences({ appliances: ['nope' as never] }).appliances).toEqual(
      DEFAULT_PREFERENCES.appliances
    );
  });

  it('de-duplicates lists', () => {
    const result = normalizePreferences({
      dislikedIngredientIds: ['onion', 'onion', 'carrot'],
      avoidedAllergens: ['nuts', 'nuts'],
    });
    expect(result.dislikedIngredientIds).toEqual(['onion', 'carrot']);
    expect(result.avoidedAllergens).toEqual(['nuts']);
  });

  it('clamps household size and dinners into range', () => {
    expect(normalizePreferences({ householdSize: 0 }).householdSize).toBe(1);
    expect(normalizePreferences({ householdSize: 99 }).householdSize).toBe(12);
    expect(normalizePreferences({ dinnersPerWeek: 0 }).dinnersPerWeek).toBe(1);
    expect(normalizePreferences({ dinnersPerWeek: 12 }).dinnersPerWeek).toBe(7);
  });

  it('rejects a non-positive or non-numeric budget', () => {
    expect(normalizePreferences({ weeklyBudget: 0 }).weeklyBudget).toBe(
      DEFAULT_PREFERENCES.weeklyBudget
    );
    expect(normalizePreferences({ weeklyBudget: -10 }).weeklyBudget).toBe(
      DEFAULT_PREFERENCES.weeklyBudget
    );
    expect(normalizePreferences({ weeklyBudget: 'lots' as never }).weeklyBudget).toBe(
      DEFAULT_PREFERENCES.weeklyBudget
    );
  });

  it('survives entirely malformed stored data', () => {
    const junk = {
      diet: 42,
      dislikedIngredientIds: 'onion',
      avoidedAllergens: null,
      appliances: 'oven',
      householdSize: 'four',
      weeklyBudget: NaN,
      supermarketId: 7,
      dinnersPerWeek: null,
      maxCookMinutes: -1,
    } as never;
    expect(() => normalizePreferences(junk)).not.toThrow();
    expect(normalizePreferences(junk)).toEqual(DEFAULT_PREFERENCES);
  });

  it('is idempotent', () => {
    const once = normalizePreferences({ diet: 'vegan', householdSize: 99 });
    expect(normalizePreferences(once)).toEqual(once);
  });
});

describe('supermarket resolution', () => {
  it('finds a known retailer', () => {
    expect(findSupermarket('aldi')?.name).toBe('Aldi');
  });

  it('returns undefined for an unknown id', () => {
    expect(findSupermarket('not-a-shop')).toBeUndefined();
  });

  it('falls back to the default rather than throwing', () => {
    expect(resolveSupermarket('not-a-shop').id).toBe(DEFAULT_SUPERMARKET_ID);
    expect(DEFAULT_SUPERMARKET_ID).toBe('mercadona');
  });
});

describe('labels', () => {
  it('names diets, appliances, allergens and cuisines in Spanish', () => {
    expect(dietLabel('vegan')).toBe('Vegana');
    expect(applianceLabel('air-fryer')).toBe('Freidora de aire');
    expect(allergenLabel('shellfish')).toBe('Marisco');
    expect(cuisineLabel('mediterranean')).toBe('Mediterránea');
  });

  it('falls back to the raw id when unknown', () => {
    expect(dietLabel('mystery' as never)).toBe('mystery');
    expect(applianceLabel('mystery' as never)).toBe('mystery');
    expect(allergenLabel('mystery' as never)).toBe('mystery');
    expect(cuisineLabel('mystery' as never)).toBe('mystery');
  });
});
