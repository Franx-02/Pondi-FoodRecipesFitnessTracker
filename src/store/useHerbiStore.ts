import AsyncStorage from '@react-native-async-storage/async-storage';
import { useMemo } from 'react';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { CATALOG } from '@/data/catalog';
import { resolveSupermarket } from '@/data/supermarkets';
import { summarizeBudget } from '@/domain/budget';
import { weekStartFor } from '@/domain/dates';
import {
  clampServings,
  generateWeekPlan,
  reconcilePlan,
  removeMeal,
  setMeal,
  setServings,
  swapMeal,
} from '@/domain/planner';
import { DEFAULT_PREFERENCES, normalizePreferences } from '@/domain/preferences';
import { buildShoppingList } from '@/domain/shopping';
import type { BudgetSummary, Preferences, ShoppingList, Supermarket, WeekPlan } from '@/domain/types';

export const STORAGE_KEY = 'herbi-store-v1';

export interface HerbiState {
  hydrated: boolean;
  onboardingComplete: boolean;
  preferences: Preferences;
  plan: WeekPlan;
  /** Ingredient ids ticked off in the shopping list. */
  checkedIngredientIds: string[];
  favouriteRecipeIds: string[];
  /** Recipes swiped away in Discover, so they stop being suggested. */
  dismissedRecipeIds: string[];
  /** Bumped on every regenerate so plans are reproducible but not repetitive. */
  seed: number;
  /** Recipes the user has ever put on a plan, newest first. */
  cookedRecipeIds: string[];

  setPreferences: (patch: Partial<Preferences>) => void;
  toggleDislike: (ingredientId: string) => void;
  toggleAllergen: (allergen: Preferences['avoidedAllergens'][number]) => void;
  toggleAppliance: (appliance: Preferences['appliances'][number]) => void;
  completeOnboarding: () => void;

  regeneratePlan: () => void;
  swapDay: (dayIndex: number) => void;
  assignRecipe: (dayIndex: number, recipeId: string) => void;
  addToFirstFreeDay: (recipeId: string) => number | undefined;
  clearDay: (dayIndex: number) => void;
  setDayServings: (dayIndex: number, servings: number) => void;

  toggleChecked: (ingredientId: string) => void;
  clearChecked: () => void;
  toggleFavourite: (recipeId: string) => void;
  dismissRecipe: (recipeId: string) => void;
  resetDismissed: () => void;
  resetAll: () => void;
}

function emptyPlan(): WeekPlan {
  return { weekStart: weekStartFor(), meals: [] };
}

const initialState = {
  hydrated: false,
  onboardingComplete: false,
  preferences: DEFAULT_PREFERENCES,
  plan: emptyPlan(),
  checkedIngredientIds: [] as string[],
  favouriteRecipeIds: [] as string[],
  dismissedRecipeIds: [] as string[],
  seed: 1,
  cookedRecipeIds: [] as string[],
};

function toggle<T>(list: T[], value: T): T[] {
  return list.includes(value) ? list.filter((item) => item !== value) : [...list, value];
}

function rememberCooked(existing: string[], recipeIds: string[]): string[] {
  return [...new Set([...recipeIds, ...existing])].slice(0, 60);
}

export const useHerbiStore = create<HerbiState>()(
  persist(
    (set, get) => ({
      ...initialState,

      setPreferences: (patch) => {
        const preferences = normalizePreferences({ ...get().preferences, ...patch });
        const supermarket = resolveSupermarket(preferences.supermarketId);
        // Keep the existing week but drop anything the new preferences forbid.
        const plan = reconcilePlan(get().plan, {
          catalog: CATALOG,
          prefs: preferences,
          supermarket,
          seed: get().seed,
          dinnersPerWeek: preferences.dinnersPerWeek,
        });
        set({ preferences, plan });
      },

      toggleDislike: (ingredientId) =>
        get().setPreferences({
          dislikedIngredientIds: toggle(get().preferences.dislikedIngredientIds, ingredientId),
        }),

      toggleAllergen: (allergen) =>
        get().setPreferences({
          avoidedAllergens: toggle(get().preferences.avoidedAllergens, allergen),
        }),

      toggleAppliance: (appliance) => {
        const next = toggle(get().preferences.appliances, appliance);
        // Refuse to leave the household with no way to cook anything.
        if (next.length === 0) return;
        get().setPreferences({ appliances: next });
      },

      completeOnboarding: () => {
        set({ onboardingComplete: true });
        get().regeneratePlan();
      },

      regeneratePlan: () => {
        const { preferences, seed } = get();
        const supermarket = resolveSupermarket(preferences.supermarketId);
        const nextSeed = seed + 1;
        const result = generateWeekPlan({
          catalog: CATALOG,
          prefs: preferences,
          supermarket,
          weekStart: weekStartFor(),
          seed: nextSeed,
        });
        set({
          plan: result.plan,
          seed: nextSeed,
          checkedIngredientIds: [],
          cookedRecipeIds: rememberCooked(
            get().cookedRecipeIds,
            result.plan.meals.map((meal) => meal.recipeId)
          ),
        });
      },

      swapDay: (dayIndex) => {
        const { preferences, seed, plan, dismissedRecipeIds } = get();
        const supermarket = resolveSupermarket(preferences.supermarketId);
        const nextSeed = seed + 1;
        const next = swapMeal(plan, dayIndex, {
          catalog: CATALOG,
          prefs: preferences,
          supermarket,
          seed: nextSeed,
          exclude: dismissedRecipeIds,
        });
        set({
          plan: next,
          seed: nextSeed,
          cookedRecipeIds: rememberCooked(
            get().cookedRecipeIds,
            next.meals.map((meal) => meal.recipeId)
          ),
        });
      },

      assignRecipe: (dayIndex, recipeId) => {
        const { plan, preferences } = get();
        const next = setMeal(plan, dayIndex, recipeId, preferences.householdSize);
        set({ plan: next, cookedRecipeIds: rememberCooked(get().cookedRecipeIds, [recipeId]) });
      },

      addToFirstFreeDay: (recipeId) => {
        const { plan, preferences } = get();
        if (plan.meals.some((meal) => meal.recipeId === recipeId)) return undefined;
        for (let day = 0; day < preferences.dinnersPerWeek; day++) {
          if (!plan.meals.some((meal) => meal.dayIndex === day)) {
            get().assignRecipe(day, recipeId);
            return day;
          }
        }
        return undefined;
      },

      clearDay: (dayIndex) => set({ plan: removeMeal(get().plan, dayIndex) }),

      setDayServings: (dayIndex, servings) =>
        set({ plan: setServings(get().plan, dayIndex, clampServings(servings)) }),

      toggleChecked: (ingredientId) =>
        set({ checkedIngredientIds: toggle(get().checkedIngredientIds, ingredientId) }),

      clearChecked: () => set({ checkedIngredientIds: [] }),

      toggleFavourite: (recipeId) =>
        set({ favouriteRecipeIds: toggle(get().favouriteRecipeIds, recipeId) }),

      dismissRecipe: (recipeId) =>
        set({ dismissedRecipeIds: [...new Set([...get().dismissedRecipeIds, recipeId])] }),

      resetDismissed: () => set({ dismissedRecipeIds: [] }),

      resetAll: () => set({ ...initialState, hydrated: true, plan: emptyPlan() }),
    }),
    {
      name: STORAGE_KEY,
      storage: createJSONStorage(() => AsyncStorage),
      // Only plain data is persisted; `hydrated` is runtime-only.
      partialize: (state) => ({
        onboardingComplete: state.onboardingComplete,
        preferences: state.preferences,
        plan: state.plan,
        checkedIngredientIds: state.checkedIngredientIds,
        favouriteRecipeIds: state.favouriteRecipeIds,
        dismissedRecipeIds: state.dismissedRecipeIds,
        seed: state.seed,
        cookedRecipeIds: state.cookedRecipeIds,
      }),
      onRehydrateStorage: () => (state) => {
        // Repair anything an older app version wrote before marking ready.
        if (state) state.preferences = normalizePreferences(state.preferences);
        useHerbiStore.setState({ hydrated: true });
      },
      version: 1,
    }
  )
);

// ---------------------------------------------------------------- selectors

/**
 * Plain selectors for non-React callers (tests, other domain code). Components
 * must use the hooks below instead: these build a fresh object on every call,
 * which `useSyncExternalStore` would treat as a changed snapshot and re-render
 * forever.
 */
export function selectSupermarket(state: HerbiState): Supermarket {
  return resolveSupermarket(state.preferences.supermarketId);
}

export function selectShoppingList(state: HerbiState): ShoppingList {
  return buildShoppingList(state.plan, CATALOG, selectSupermarket(state));
}

export function selectBudget(state: HerbiState): BudgetSummary {
  return summarizeBudget(state.plan, CATALOG, selectSupermarket(state), state.preferences.weeklyBudget);
}

// -------------------------------------------------------------------- hooks

/** Stable across renders: retailers come from a fixed catalog array. */
export function useSupermarket(): Supermarket {
  const supermarketId = useHerbiStore((state) => state.preferences.supermarketId);
  return useMemo(() => resolveSupermarket(supermarketId), [supermarketId]);
}

export function useShoppingList(): ShoppingList {
  const plan = useHerbiStore((state) => state.plan);
  const supermarket = useSupermarket();
  return useMemo(() => buildShoppingList(plan, CATALOG, supermarket), [plan, supermarket]);
}

export function useBudget(): BudgetSummary {
  const plan = useHerbiStore((state) => state.plan);
  const weeklyBudget = useHerbiStore((state) => state.preferences.weeklyBudget);
  const supermarket = useSupermarket();
  return useMemo(
    () => summarizeBudget(plan, CATALOG, supermarket, weeklyBudget),
    [plan, supermarket, weeklyBudget]
  );
}

/**
 * Test helper: return the data back to defaults while keeping the action
 * closures intact (a replacing `setState` would strip them).
 */
export function resetHerbiStoreForTests(): void {
  useHerbiStore.setState({ ...initialState, hydrated: true, plan: emptyPlan() });
}
