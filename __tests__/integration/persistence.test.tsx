import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, screen, waitFor } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';

import { resetHerbiStoreForTests, STORAGE_KEY, useHerbiStore } from '@/store/useHerbiStore';

const store = () => useHerbiStore.getState();

beforeEach(async () => {
  resetHerbiStoreForTests();
  await AsyncStorage.clear();
});

/** Waits for the persist middleware to flush the current state to storage. */
async function savedState(): Promise<string> {
  let raw: string | null = null;
  await waitFor(async () => {
    raw = await AsyncStorage.getItem(STORAGE_KEY);
    expect(raw).not.toBeNull();
  });
  return raw as unknown as string;
}

/**
 * Simulates closing and reopening the app: the in-memory store goes away, the
 * given payload is what was on disk, and the store reads it back on launch.
 *
 * Resetting the store also triggers a persist write, so the payload is restored
 * *after* the reset — otherwise the blank state would overwrite what we are
 * trying to load.
 */
async function restartWith(raw: string | null): Promise<void> {
  resetHerbiStoreForTests();
  await act(async () => {
    if (raw === null) await AsyncStorage.removeItem(STORAGE_KEY);
    else await AsyncStorage.setItem(STORAGE_KEY, raw);
    await useHerbiStore.persist.rehydrate();
  });
}

describe('persistence', () => {
  it('writes the plan and preferences to storage', async () => {
    act(() => {
      store().setPreferences({ diet: 'vegan', supermarketId: 'aldi', appliances: ['hob', 'oven'] });
      store().completeOnboarding();
    });

    const saved = JSON.parse(await savedState()).state;
    expect(saved.preferences.diet).toBe('vegan');
    expect(saved.preferences.supermarketId).toBe('aldi');
    expect(saved.plan.meals.length).toBeGreaterThan(0);
    expect(saved.onboardingComplete).toBe(true);
  });

  it('restores the same week after a restart', async () => {
    act(() => {
      store().setPreferences({ appliances: ['hob', 'oven', 'air-fryer'] });
      store().completeOnboarding();
      store().toggleFavourite('carbonara');
      store().toggleChecked('onion');
    });
    const before = store().plan.meals;
    const raw = await savedState();

    await restartWith(raw);

    expect(store().plan.meals).toEqual(before);
    expect(store().favouriteRecipeIds).toEqual(['carbonara']);
    expect(store().checkedIngredientIds).toEqual(['onion']);
    expect(store().onboardingComplete).toBe(true);
  });

  it('sends a restored user straight to their plan', async () => {
    act(() => {
      store().completeOnboarding();
    });
    await restartWith(await savedState());

    renderRouter('app', { initialUrl: '/' });
    await waitFor(() => expect(screen.getByTestId('plan-screen')).toBeOnTheScreen());
  });

  it('repairs corrupt stored preferences instead of crashing', async () => {
    await restartWith(
      JSON.stringify({
        version: 1,
        state: {
          onboardingComplete: true,
          preferences: { diet: 'carnivore', appliances: [], householdSize: 'lots' },
          plan: { weekStart: '2026-08-03', meals: [] },
          checkedIngredientIds: [],
          favouriteRecipeIds: [],
          dismissedRecipeIds: [],
          seed: 1,
          cookedRecipeIds: [],
        },
      })
    );

    expect(store().preferences.diet).toBe('omnivore');
    expect(store().preferences.appliances.length).toBeGreaterThan(0);
    expect(store().preferences.householdSize).toBe(2);

    renderRouter('app', { initialUrl: '/' });
    await waitFor(() => expect(screen.getByTestId('plan-screen')).toBeOnTheScreen());
  });

  // Where the blank store then sends the user is covered by navigation.test.tsx,
  // which renders from a clean module: expo-router keeps its navigation state in
  // a module-level store, so a second render in this file would inherit the
  // previous test's route.
  it('starts fresh when there is nothing stored', async () => {
    await restartWith(null);

    expect(store().onboardingComplete).toBe(false);
    expect(store().plan.meals).toEqual([]);
    expect(store().favouriteRecipeIds).toEqual([]);
  });
});
