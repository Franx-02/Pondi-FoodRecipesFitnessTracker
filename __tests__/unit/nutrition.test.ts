import { CATALOG } from '@/data/catalog';
import { averageNutritionPerServing, EMPTY_NUTRITION, macroSplit } from '@/domain/nutrition';
import type { WeekPlan } from '@/domain/types';

function plan(recipeIds: string[]): WeekPlan {
  return {
    weekStart: '2026-08-03',
    meals: recipeIds.map((recipeId, dayIndex) => ({ dayIndex, recipeId, servings: 2 })),
  };
}

describe('averageNutritionPerServing', () => {
  it('returns zeroes for an empty plan', () => {
    expect(averageNutritionPerServing(plan([]), CATALOG)).toEqual(EMPTY_NUTRITION);
  });

  it('returns the recipe itself for a single meal', () => {
    const carbonara = CATALOG.recipes.find((r) => r.id === 'carbonara')!;
    expect(averageNutritionPerServing(plan(['carbonara']), CATALOG)).toEqual(
      carbonara.nutritionPerServing
    );
  });

  it('averages across meals', () => {
    const ids = ['carbonara', 'shakshuka'];
    const recipes = ids.map((id) => CATALOG.recipes.find((r) => r.id === id)!);
    const expected = Math.round(
      (recipes[0]!.nutritionPerServing.calories + recipes[1]!.nutritionPerServing.calories) / 2
    );
    expect(averageNutritionPerServing(plan(ids), CATALOG).calories).toBe(expected);
  });

  it('ignores meals whose recipe is gone', () => {
    const withGhost: WeekPlan = {
      weekStart: '2026-08-03',
      meals: [
        { dayIndex: 0, recipeId: 'carbonara', servings: 2 },
        { dayIndex: 1, recipeId: 'deleted', servings: 2 },
      ],
    };
    expect(averageNutritionPerServing(withGhost, CATALOG)).toEqual(
      averageNutritionPerServing(plan(['carbonara']), CATALOG)
    );
  });

  it('rounds to whole numbers', () => {
    const result = averageNutritionPerServing(plan(['carbonara', 'shakshuka', 'beef-chilli']), CATALOG);
    for (const value of Object.values(result)) {
      expect(Number.isInteger(value)).toBe(true);
    }
  });
});

describe('macroSplit', () => {
  it('always sums to exactly 100', () => {
    for (const recipe of CATALOG.recipes) {
      const split = macroSplit(recipe.nutritionPerServing);
      expect(split.protein + split.carbs + split.fat).toBe(100);
    }
  });

  it('uses 4/4/9 kcal per gram', () => {
    // 25g protein (100 kcal), 25g carbs (100 kcal), 0g fat → 50/50/0.
    expect(macroSplit({ calories: 200, protein: 25, carbs: 25, fat: 0, fibre: 0 })).toEqual({
      protein: 50,
      carbs: 50,
      fat: 0,
    });
  });

  it('weights fat more heavily per gram', () => {
    const split = macroSplit({ calories: 200, protein: 10, carbs: 10, fat: 10, fibre: 0 });
    expect(split.fat).toBeGreaterThan(split.protein);
  });

  it('returns zeroes when there are no macros', () => {
    expect(macroSplit(EMPTY_NUTRITION)).toEqual({ protein: 0, carbs: 0, fat: 0 });
  });
});
