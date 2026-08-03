import { CATALOG } from '@/data/catalog';
import { resolveSupermarket } from '@/data/supermarkets';
import { isEligible } from '@/domain/filters';
import {
  clampDinners,
  clampServings,
  fitToBudget,
  firstFreeDay,
  generateWeekPlan,
  rankByAffinity,
  reconcilePlan,
  removeMeal,
  setMeal,
  setServings,
  swapMeal,
} from '@/domain/planner';
import { DEFAULT_PREFERENCES } from '@/domain/preferences';
import { shoppingListTotal } from '@/domain/shopping';
import type { Preferences, Recipe, WeekPlan } from '@/domain/types';

const WEEK = '2026-08-03';
const tesco = resolveSupermarket('tesco');

function prefs(overrides: Partial<Preferences> = {}): Preferences {
  return {
    ...DEFAULT_PREFERENCES,
    appliances: ['hob', 'oven', 'air-fryer', 'slow-cooker'],
    ...overrides,
  };
}

function generate(overrides: Partial<Preferences> = {}, seed = 42) {
  return generateWeekPlan({
    catalog: CATALOG,
    prefs: prefs(overrides),
    supermarket: tesco,
    weekStart: WEEK,
    seed,
  });
}

function recipesIn(plan: WeekPlan): Recipe[] {
  return plan.meals
    .map((meal) => CATALOG.recipes.find((r) => r.id === meal.recipeId))
    .filter((recipe): recipe is Recipe => Boolean(recipe));
}

describe('clamping', () => {
  it('keeps dinners between 1 and 7', () => {
    expect(clampDinners(0)).toBe(1);
    expect(clampDinners(9)).toBe(7);
    expect(clampDinners(4)).toBe(4);
    expect(clampDinners(Number.NaN)).toBe(1);
  });

  it('keeps servings between 1 and 12', () => {
    expect(clampServings(0)).toBe(1);
    expect(clampServings(50)).toBe(12);
    expect(clampServings(2.4)).toBe(2);
    expect(clampServings(Number.POSITIVE_INFINITY)).toBe(1);
  });
});

describe('generateWeekPlan', () => {
  it('fills exactly the requested number of dinners', () => {
    const { plan } = generate({ dinnersPerWeek: 5 });
    expect(plan.meals).toHaveLength(5);
    expect(plan.meals.map((meal) => meal.dayIndex)).toEqual([0, 1, 2, 3, 4]);
  });

  it('is deterministic for a given seed', () => {
    const a = generate({}, 7).plan;
    const b = generate({}, 7).plan;
    expect(a).toEqual(b);
  });

  it('produces different weeks for different seeds', () => {
    const a = generate({}, 1).plan.meals.map((meal) => meal.recipeId);
    const b = generate({}, 999).plan.meals.map((meal) => meal.recipeId);
    expect(a).not.toEqual(b);
  });

  it('never repeats a recipe in the same week', () => {
    for (const seed of [1, 2, 3, 17, 512]) {
      const ids = generate({ dinnersPerWeek: 7 }, seed).plan.meals.map((meal) => meal.recipeId);
      expect(new Set(ids).size).toBe(ids.length);
    }
  });

  it('only picks recipes the household can eat', () => {
    const preferences = prefs({
      diet: 'vegan',
      dislikedIngredientIds: ['mushroom'],
      avoidedAllergens: ['nuts'],
    });
    const { plan } = generateWeekPlan({
      catalog: CATALOG,
      prefs: preferences,
      supermarket: tesco,
      weekStart: WEEK,
      seed: 5,
    });
    expect(plan.meals.length).toBeGreaterThan(0);
    for (const recipe of recipesIn(plan)) {
      expect(isEligible(recipe, preferences, CATALOG.ingredients)).toBe(true);
    }
  });

  it('sets every meal to the household size', () => {
    const { plan } = generate({ householdSize: 4 });
    for (const meal of plan.meals) expect(meal.servings).toBe(4);
  });

  it('varies the protein across the week', () => {
    const recipes = recipesIn(generate({ dinnersPerWeek: 5 }, 11).plan);
    const proteins = new Set(recipes.map((recipe) => recipe.proteinFamily));
    expect(proteins.size).toBeGreaterThanOrEqual(4);
  });

  it('varies the cuisine across the week', () => {
    const recipes = recipesIn(generate({ dinnersPerWeek: 5 }, 23).plan);
    expect(new Set(recipes.map((recipe) => recipe.cuisine)).size).toBeGreaterThanOrEqual(4);
  });

  it('reports the size of the matching pool', () => {
    expect(generate({ diet: 'vegan' }).poolSize).toBeGreaterThan(0);
    expect(generate({ diet: 'omnivore' }).poolSize).toBe(CATALOG.recipes.length);
  });

  it('reports a shortfall instead of repeating when the pool is too small', () => {
    // Only a handful of slow cooker recipes exist, so a 7-day week cannot fill.
    const result = generate({ appliances: ['slow-cooker'], dinnersPerWeek: 7 });
    expect(result.poolSize).toBeLessThan(7);
    expect(result.plan.meals).toHaveLength(result.poolSize);
    expect(result.shortfall).toBe(7 - result.poolSize);
  });

  it('produces an empty plan rather than throwing when nothing is eligible', () => {
    const result = generate({ appliances: ['microwave'] });
    expect(result.plan.meals).toEqual([]);
    expect(result.poolSize).toBe(0);
    expect(result.shortfall).toBe(5);
  });

  it('keeps pinned days untouched', () => {
    const result = generateWeekPlan({
      catalog: CATALOG,
      prefs: prefs(),
      supermarket: tesco,
      weekStart: WEEK,
      seed: 3,
      keep: [{ dayIndex: 0, recipeId: 'carbonara', servings: 2 }],
    });
    expect(result.plan.meals.find((meal) => meal.dayIndex === 0)?.recipeId).toBe('carbonara');
  });

  it('stamps the requested week start', () => {
    expect(generate().plan.weekStart).toBe(WEEK);
  });
});

describe('fitToBudget', () => {
  it('brings an expensive week down toward a tight budget', () => {
    const tight = prefs({ weeklyBudget: 30, dinnersPerWeek: 5 });
    const unconstrained = generateWeekPlan({
      catalog: CATALOG,
      prefs: { ...tight, weeklyBudget: 500 },
      supermarket: tesco,
      weekStart: WEEK,
      seed: 8,
    }).plan;

    const before = shoppingListTotal(unconstrained, CATALOG, tesco);
    const after = shoppingListTotal(
      fitToBudget(unconstrained, { catalog: CATALOG, prefs: tight, supermarket: tesco }),
      CATALOG,
      tesco
    );
    expect(after).toBeLessThan(before);
  });

  it('leaves a plan alone when it already fits', () => {
    const generous = prefs({ weeklyBudget: 1000 });
    const plan = generate({ weeklyBudget: 1000 }, 4).plan;
    expect(fitToBudget(plan, { catalog: CATALOG, prefs: generous, supermarket: tesco })).toEqual(plan);
  });

  it('never swaps a pinned day', () => {
    const plan = generate({ weeklyBudget: 1000 }, 6).plan;
    const pinned = plan.meals[0]!;
    const fitted = fitToBudget(plan, {
      catalog: CATALOG,
      prefs: prefs({ weeklyBudget: 5 }),
      supermarket: tesco,
      keepDays: [pinned.dayIndex],
    });
    expect(fitted.meals.find((meal) => meal.dayIndex === pinned.dayIndex)?.recipeId).toBe(
      pinned.recipeId
    );
  });

  it('keeps every meal eligible while economising', () => {
    const vegan = prefs({ diet: 'vegan', weeklyBudget: 15 });
    const plan = fitToBudget(generate({ diet: 'vegan', weeklyBudget: 500 }, 9).plan, {
      catalog: CATALOG,
      prefs: vegan,
      supermarket: tesco,
    });
    for (const recipe of recipesIn(plan)) {
      expect(recipe.diets).toContain('vegan');
    }
  });

  it('terminates on an impossible budget instead of looping', () => {
    const plan = generate({}, 12).plan;
    const fitted = fitToBudget(plan, {
      catalog: CATALOG,
      prefs: prefs({ weeklyBudget: 0.01 }),
      supermarket: tesco,
    });
    expect(fitted.meals).toHaveLength(plan.meals.length);
  });

  it('is a no-op without a budget or without meals', () => {
    const plan = generate({}, 13).plan;
    expect(fitToBudget(plan, { catalog: CATALOG, prefs: prefs({ weeklyBudget: 0 }), supermarket: tesco })).toBe(plan);
    const empty: WeekPlan = { weekStart: WEEK, meals: [] };
    expect(fitToBudget(empty, { catalog: CATALOG, prefs: prefs(), supermarket: tesco })).toBe(empty);
  });
});

describe('swapMeal', () => {
  const base = generate({ dinnersPerWeek: 5 }, 21).plan;

  it('replaces the recipe on that day only', () => {
    const swapped = swapMeal(base, 2, { catalog: CATALOG, prefs: prefs(), supermarket: tesco, seed: 77 });
    expect(swapped.meals.find((meal) => meal.dayIndex === 2)?.recipeId).not.toBe(
      base.meals.find((meal) => meal.dayIndex === 2)?.recipeId
    );
    for (const day of [0, 1, 3, 4]) {
      expect(swapped.meals.find((meal) => meal.dayIndex === day)?.recipeId).toBe(
        base.meals.find((meal) => meal.dayIndex === day)?.recipeId
      );
    }
  });

  it('keeps the servings for that day', () => {
    const withServings = setServings(base, 1, 6);
    const swapped = swapMeal(withServings, 1, {
      catalog: CATALOG,
      prefs: prefs(),
      supermarket: tesco,
      seed: 5,
    });
    expect(swapped.meals.find((meal) => meal.dayIndex === 1)?.servings).toBe(6);
  });

  it('never introduces a recipe already on the plan', () => {
    let plan = base;
    for (let i = 0; i < 6; i++) {
      plan = swapMeal(plan, 0, { catalog: CATALOG, prefs: prefs(), supermarket: tesco, seed: i });
      const ids = plan.meals.map((meal) => meal.recipeId);
      expect(new Set(ids).size).toBe(ids.length);
    }
  });

  it('honours the exclusion list', () => {
    const exclude = CATALOG.recipes.slice(0, 30).map((recipe) => recipe.id);
    const swapped = swapMeal(base, 0, {
      catalog: CATALOG,
      prefs: prefs(),
      supermarket: tesco,
      seed: 2,
      exclude,
    });
    const chosen = swapped.meals.find((meal) => meal.dayIndex === 0)?.recipeId;
    expect(exclude).not.toContain(chosen);
  });

  it('respects preferences when swapping', () => {
    const vegan = prefs({ diet: 'vegan' });
    const veganPlan = generate({ diet: 'vegan' }, 31).plan;
    const swapped = swapMeal(veganPlan, 0, {
      catalog: CATALOG,
      prefs: vegan,
      supermarket: tesco,
      seed: 44,
    });
    for (const recipe of recipesIn(swapped)) expect(recipe.diets).toContain('vegan');
  });

  it('prefers a replacement that keeps the shop within budget', () => {
    const budget = 40;
    const plan = generate({ weeklyBudget: budget, dinnersPerWeek: 4 }, 15).plan;
    const swapped = swapMeal(plan, 0, {
      catalog: CATALOG,
      prefs: prefs({ weeklyBudget: budget, dinnersPerWeek: 4 }),
      supermarket: tesco,
      seed: 6,
    });
    expect(shoppingListTotal(swapped, CATALOG, tesco)).toBeLessThanOrEqual(budget);
  });

  it('returns the plan unchanged for a day with no meal', () => {
    expect(swapMeal(base, 6, { catalog: CATALOG, prefs: prefs(), supermarket: tesco, seed: 1 })).toBe(
      base
    );
  });

  it('returns the plan unchanged when nothing else is eligible', () => {
    const plan: WeekPlan = {
      weekStart: WEEK,
      meals: [{ dayIndex: 0, recipeId: 'carbonara', servings: 2 }],
    };
    const exclude = CATALOG.recipes.map((recipe) => recipe.id);
    expect(
      swapMeal(plan, 0, { catalog: CATALOG, prefs: prefs(), supermarket: tesco, seed: 1, exclude })
    ).toBe(plan);
  });
});

describe('plan edits', () => {
  const base = generate({ dinnersPerWeek: 5 }, 3).plan;

  it('sets a meal on an empty day', () => {
    const cleared = removeMeal(base, 2);
    const filled = setMeal(cleared, 2, 'carbonara', 3);
    expect(filled.meals.find((meal) => meal.dayIndex === 2)).toEqual({
      dayIndex: 2,
      recipeId: 'carbonara',
      servings: 3,
    });
  });

  it('replaces rather than duplicates an existing day', () => {
    const replaced = setMeal(base, 0, 'carbonara', 2);
    expect(replaced.meals.filter((meal) => meal.dayIndex === 0)).toHaveLength(1);
  });

  it('keeps meals sorted by day', () => {
    const shuffled = setMeal(setMeal(base, 6, 'carbonara', 2), 5, 'shakshuka', 2);
    const days = shuffled.meals.map((meal) => meal.dayIndex);
    expect(days).toEqual([...days].sort((a, b) => a - b));
  });

  it('clamps servings on set and update', () => {
    expect(setMeal(base, 0, 'carbonara', 99).meals[0]?.servings).toBe(12);
    expect(setServings(base, 0, 0).meals[0]?.servings).toBe(1);
  });

  it('removes a day without touching the others', () => {
    const removed = removeMeal(base, 1);
    expect(removed.meals).toHaveLength(base.meals.length - 1);
    expect(removed.meals.some((meal) => meal.dayIndex === 1)).toBe(false);
  });

  it('finds the first free day', () => {
    expect(firstFreeDay(base, 7)).toBe(5);
    expect(firstFreeDay(base, 5)).toBeUndefined();
    expect(firstFreeDay(removeMeal(base, 2), 5)).toBe(2);
  });
});

describe('reconcilePlan', () => {
  const options = { catalog: CATALOG, supermarket: tesco, seed: 4 };

  it('drops days beyond a shortened week', () => {
    const plan = generate({ dinnersPerWeek: 7 }, 2).plan;
    const reconciled = reconcilePlan(plan, { ...options, prefs: prefs(), dinnersPerWeek: 3 });
    expect(reconciled.meals).toHaveLength(3);
    expect(Math.max(...reconciled.meals.map((meal) => meal.dayIndex))).toBeLessThan(3);
  });

  it('replaces meals that a stricter diet forbids', () => {
    const omnivorePlan = generate({ dinnersPerWeek: 5 }, 19).plan;
    const vegan = prefs({ diet: 'vegan' });
    const reconciled = reconcilePlan(omnivorePlan, { ...options, prefs: vegan, dinnersPerWeek: 5 });
    for (const recipe of recipesIn(reconciled)) {
      expect(recipe.diets).toContain('vegan');
    }
  });

  it('keeps meals that are still allowed', () => {
    const plan: WeekPlan = {
      weekStart: WEEK,
      meals: [
        { dayIndex: 0, recipeId: 'chickpea-curry', servings: 2 }, // vegan
        { dayIndex: 1, recipeId: 'carbonara', servings: 2 }, // not vegan
      ],
    };
    const reconciled = reconcilePlan(plan, {
      ...options,
      prefs: prefs({ diet: 'vegan' }),
      dinnersPerWeek: 5,
    });
    expect(reconciled.meals.find((meal) => meal.dayIndex === 0)?.recipeId).toBe('chickpea-curry');
    expect(reconciled.meals.find((meal) => meal.dayIndex === 1)?.recipeId).not.toBe('carbonara');
  });

  it('empties the day when no replacement is possible', () => {
    const plan: WeekPlan = {
      weekStart: WEEK,
      meals: [{ dayIndex: 0, recipeId: 'carbonara', servings: 2 }],
    };
    const reconciled = reconcilePlan(plan, {
      ...options,
      prefs: prefs({ appliances: ['microwave'] }),
      dinnersPerWeek: 5,
    });
    expect(reconciled.meals).toEqual([]);
  });

  it('leaves a compliant plan alone', () => {
    const plan = generate({ dinnersPerWeek: 5 }, 27).plan;
    const reconciled = reconcilePlan(plan, { ...options, prefs: prefs(), dinnersPerWeek: 5 });
    expect(reconciled.meals).toEqual(plan.meals);
  });
});

describe('rankByAffinity', () => {
  const italian = CATALOG.recipes.filter((recipe) => recipe.cuisine === 'italian');
  const thai = CATALOG.recipes.filter((recipe) => recipe.cuisine === 'thai');

  it('returns the pool untouched with no history', () => {
    const pool = [...thai, ...italian];
    expect(rankByAffinity(pool, [])).toEqual(pool);
  });

  it('floats cuisines the household already cooks to the top', () => {
    const pool = [...thai, ...italian];
    const ranked = rankByAffinity(pool, [italian[0]!]);
    expect(ranked[0]?.cuisine).toBe('italian');
  });

  it('keeps the original order for equally scored recipes', () => {
    const pool = [...thai];
    expect(rankByAffinity(pool, [italian[0]!])).toEqual(pool);
  });

  it('does not add or lose recipes', () => {
    const pool = CATALOG.recipes;
    const ranked = rankByAffinity(pool, [italian[0]!, thai[0]!]);
    expect(ranked).toHaveLength(pool.length);
    expect(new Set(ranked.map((r) => r.id))).toEqual(new Set(pool.map((r) => r.id)));
  });
});
