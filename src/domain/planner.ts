import { eligibleRecipes } from '@/domain/filters';
import { createRng, shuffle } from '@/domain/rng';
import { shoppingListTotal } from '@/domain/shopping';
import type { Catalog, PlannedMeal, Preferences, Recipe, Supermarket, WeekPlan } from '@/domain/types';

export interface PlanRequest {
  catalog: Catalog;
  prefs: Preferences;
  supermarket: Supermarket;
  weekStart: string;
  seed: number;
  /** Meals the user pinned; these days are never reassigned. */
  keep?: PlannedMeal[];
}

export interface PlanResult {
  plan: WeekPlan;
  /** Dinners that could not be filled because the eligible pool ran out. */
  shortfall: number;
  /** How many recipes matched the household's preferences at all. */
  poolSize: number;
}

/** Repeating a protein is worse than repeating a cuisine. */
const PROTEIN_PENALTY = 3;
const CUISINE_PENALTY = 2;
const MAX_BUDGET_PASSES = 12;

function varietyPenalty(candidate: Recipe, chosen: Recipe[]): number {
  let penalty = 0;
  for (const recipe of chosen) {
    if (recipe.proteinFamily === candidate.proteinFamily) penalty += PROTEIN_PENALTY;
    if (recipe.cuisine === candidate.cuisine) penalty += CUISINE_PENALTY;
  }
  return penalty;
}

/**
 * Picks the candidate that repeats the least of what is already on the plan.
 * `pool` is pre-shuffled, so ties resolve to the earlier shuffled entry and the
 * whole selection stays deterministic for a given seed.
 */
function pickMostVaried(pool: Recipe[], chosen: Recipe[]): Recipe | undefined {
  let best: Recipe | undefined;
  let bestPenalty = Number.POSITIVE_INFINITY;
  for (const candidate of pool) {
    const penalty = varietyPenalty(candidate, chosen);
    if (penalty < bestPenalty) {
      best = candidate;
      bestPenalty = penalty;
      if (penalty === 0) break;
    }
  }
  return best;
}

export function clampDinners(value: number): number {
  if (!Number.isFinite(value)) return 1;
  return Math.min(7, Math.max(1, Math.round(value)));
}

export function clampServings(value: number): number {
  if (!Number.isFinite(value)) return 1;
  return Math.min(12, Math.max(1, Math.round(value)));
}

/**
 * Builds a week of dinners: eligible recipes only, as varied as the pool
 * allows, then nudged down toward the weekly budget.
 */
export function generateWeekPlan(request: PlanRequest): PlanResult {
  const { catalog, prefs, supermarket, weekStart, seed } = request;
  const keep = (request.keep ?? []).filter((meal) => meal.dayIndex < clampDinners(prefs.dinnersPerWeek));
  const dinners = clampDinners(prefs.dinnersPerWeek);
  const servings = clampServings(prefs.householdSize);

  const pool = eligibleRecipes(catalog, prefs);
  const rng = createRng(seed);
  const shuffled = shuffle(pool, rng);

  const meals: PlannedMeal[] = keep.map((meal) => ({ ...meal }));
  const usedIds = new Set(meals.map((meal) => meal.recipeId));
  const chosen: Recipe[] = meals
    .map((meal) => catalog.recipes.find((r) => r.id === meal.recipeId))
    .filter((recipe): recipe is Recipe => Boolean(recipe));

  for (let dayIndex = 0; dayIndex < dinners; dayIndex++) {
    if (meals.some((meal) => meal.dayIndex === dayIndex)) continue;

    const available = shuffled.filter((recipe) => !usedIds.has(recipe.id));
    const pick = pickMostVaried(available, chosen);
    if (!pick) break; // pool exhausted — leave the day empty rather than repeat

    meals.push({ dayIndex, recipeId: pick.id, servings });
    usedIds.add(pick.id);
    chosen.push(pick);
  }

  meals.sort((a, b) => a.dayIndex - b.dayIndex);
  const plan: WeekPlan = { weekStart, meals };
  const optimized = fitToBudget(plan, { catalog, prefs, supermarket, keepDays: keep.map((m) => m.dayIndex) });

  return {
    plan: optimized,
    shortfall: dinners - optimized.meals.length,
    poolSize: pool.length,
  };
}

interface FitOptions {
  catalog: Catalog;
  prefs: Preferences;
  supermarket: Supermarket;
  keepDays?: number[];
}

/**
 * Swaps the costliest meal for a cheaper eligible one until the shop fits the
 * weekly budget, or until no swap helps. Pinned days are never touched, and the
 * pass always terminates: each accepted swap strictly lowers the total.
 */
export function fitToBudget(plan: WeekPlan, options: FitOptions): WeekPlan {
  const { catalog, prefs, supermarket } = options;
  const keepDays = new Set(options.keepDays ?? []);
  if (prefs.weeklyBudget <= 0 || plan.meals.length === 0) return plan;

  const pool = eligibleRecipes(catalog, prefs);
  if (pool.length === 0) return plan;

  let current: WeekPlan = { ...plan, meals: plan.meals.map((meal) => ({ ...meal })) };
  let total = shoppingListTotal(current, catalog, supermarket);

  for (let pass = 0; pass < MAX_BUDGET_PASSES && total > prefs.weeklyBudget; pass++) {
    const target = costliestMeal(current, catalog, supermarket, keepDays);
    if (!target) break;

    const inPlan = new Set(current.meals.map((meal) => meal.recipeId));
    let bestPlan: WeekPlan | undefined;
    let bestTotal = total;

    for (const candidate of pool) {
      if (inPlan.has(candidate.id)) continue;
      const trial: WeekPlan = {
        ...current,
        meals: current.meals.map((meal) =>
          meal.dayIndex === target.dayIndex ? { ...meal, recipeId: candidate.id } : meal
        ),
      };
      const trialTotal = shoppingListTotal(trial, catalog, supermarket);
      if (trialTotal < bestTotal) {
        bestTotal = trialTotal;
        bestPlan = trial;
      }
    }

    if (!bestPlan) break;
    current = bestPlan;
    total = bestTotal;
  }

  return current;
}

/** The meal whose removal would save the most, ignoring pinned days. */
function costliestMeal(
  plan: WeekPlan,
  catalog: Catalog,
  supermarket: Supermarket,
  keepDays: Set<number>
): PlannedMeal | undefined {
  const total = shoppingListTotal(plan, catalog, supermarket);
  let worst: PlannedMeal | undefined;
  let worstSaving = -Infinity;

  for (const meal of plan.meals) {
    if (keepDays.has(meal.dayIndex)) continue;
    const without: WeekPlan = { ...plan, meals: plan.meals.filter((m) => m.dayIndex !== meal.dayIndex) };
    const saving = total - shoppingListTotal(without, catalog, supermarket);
    if (saving > worstSaving) {
      worstSaving = saving;
      worst = meal;
    }
  }
  return worst;
}

export interface SwapOptions {
  catalog: Catalog;
  prefs: Preferences;
  supermarket: Supermarket;
  seed: number;
  /** Recipes the user already rejected this session. */
  exclude?: string[];
}

/**
 * Herbi's "not feeling this one" action: a fresh suggestion for a single day
 * that still fits the diet, the appliances and — where possible — the budget,
 * without rebuilding the rest of the week.
 */
export function swapMeal(plan: WeekPlan, dayIndex: number, options: SwapOptions): WeekPlan {
  const { catalog, prefs, supermarket, seed } = options;
  const meal = plan.meals.find((m) => m.dayIndex === dayIndex);
  if (!meal) return plan;

  const excluded = new Set([...(options.exclude ?? []), ...plan.meals.map((m) => m.recipeId)]);
  const pool = eligibleRecipes(catalog, prefs).filter((recipe) => !excluded.has(recipe.id));
  if (pool.length === 0) return plan;

  const rng = createRng(seed);
  const shuffled = shuffle(pool, rng);
  const others = plan.meals
    .filter((m) => m.dayIndex !== dayIndex)
    .map((m) => catalog.recipes.find((r) => r.id === m.recipeId))
    .filter((recipe): recipe is Recipe => Boolean(recipe));

  const withinBudget: Recipe[] = [];
  if (prefs.weeklyBudget > 0) {
    for (const candidate of shuffled) {
      const trial: WeekPlan = {
        ...plan,
        meals: plan.meals.map((m) => (m.dayIndex === dayIndex ? { ...m, recipeId: candidate.id } : m)),
      };
      if (shoppingListTotal(trial, catalog, supermarket) <= prefs.weeklyBudget) {
        withinBudget.push(candidate);
      }
    }
  }

  const preferred = withinBudget.length > 0 ? withinBudget : shuffled;
  const replacement = pickMostVaried(preferred, others) ?? preferred[0];
  if (!replacement) return plan;

  return {
    ...plan,
    meals: plan.meals.map((m) => (m.dayIndex === dayIndex ? { ...m, recipeId: replacement.id } : m)),
  };
}

export function setMeal(plan: WeekPlan, dayIndex: number, recipeId: string, servings: number): WeekPlan {
  const meals = plan.meals.filter((meal) => meal.dayIndex !== dayIndex);
  meals.push({ dayIndex, recipeId, servings: clampServings(servings) });
  meals.sort((a, b) => a.dayIndex - b.dayIndex);
  return { ...plan, meals };
}

export function removeMeal(plan: WeekPlan, dayIndex: number): WeekPlan {
  return { ...plan, meals: plan.meals.filter((meal) => meal.dayIndex !== dayIndex) };
}

export function setServings(plan: WeekPlan, dayIndex: number, servings: number): WeekPlan {
  return {
    ...plan,
    meals: plan.meals.map((meal) =>
      meal.dayIndex === dayIndex ? { ...meal, servings: clampServings(servings) } : meal
    ),
  };
}

/** First day with no dinner assigned, or undefined when the week is full. */
export function firstFreeDay(plan: WeekPlan, dinnersPerWeek: number): number | undefined {
  for (let day = 0; day < clampDinners(dinnersPerWeek); day++) {
    if (!plan.meals.some((meal) => meal.dayIndex === day)) return day;
  }
  return undefined;
}

/**
 * Brings an existing plan back in line with changed preferences: drops days
 * beyond the new week length and replaces any meal that is no longer eligible
 * (a new dislike, a stricter diet, an appliance that went away).
 *
 * Days that are still valid keep their recipe, so tightening one preference
 * does not throw away a week the user already curated.
 */
export function reconcilePlan(plan: WeekPlan, options: SwapOptions & { dinnersPerWeek: number }): WeekPlan {
  const { catalog, prefs, dinnersPerWeek } = options;
  const limit = clampDinners(dinnersPerWeek);
  const pool = eligibleRecipes(catalog, prefs);
  const eligibleIds = new Set(pool.map((recipe) => recipe.id));

  let next: WeekPlan = { ...plan, meals: plan.meals.filter((meal) => meal.dayIndex < limit) };

  for (const meal of [...next.meals]) {
    if (eligibleIds.has(meal.recipeId)) continue;
    const swapped = swapMeal(next, meal.dayIndex, options);
    // No eligible replacement exists — drop the day rather than keep something
    // the household explicitly cannot eat.
    next = swapped === next ? removeMeal(next, meal.dayIndex) : swapped;
  }

  return next;
}

/**
 * Orders suggestions by how close they are to what the household already
 * cooks — Herbi's "learns from meals you've planned" behaviour.
 */
export function rankByAffinity(recipes: Recipe[], history: Recipe[]): Recipe[] {
  if (history.length === 0) return recipes.slice();

  const cuisineCounts = new Map<string, number>();
  const proteinCounts = new Map<string, number>();
  for (const recipe of history) {
    cuisineCounts.set(recipe.cuisine, (cuisineCounts.get(recipe.cuisine) ?? 0) + 1);
    proteinCounts.set(recipe.proteinFamily, (proteinCounts.get(recipe.proteinFamily) ?? 0) + 1);
  }

  const score = (recipe: Recipe): number =>
    (cuisineCounts.get(recipe.cuisine) ?? 0) * 2 + (proteinCounts.get(recipe.proteinFamily) ?? 0);

  return recipes
    .map((recipe, index) => ({ recipe, index, score: score(recipe) }))
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .map((entry) => entry.recipe);
}
