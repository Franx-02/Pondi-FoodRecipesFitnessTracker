import type { Catalog, NutritionPerServing, WeekPlan } from '@/domain/types';

export const EMPTY_NUTRITION: NutritionPerServing = {
  calories: 0,
  protein: 0,
  carbs: 0,
  fat: 0,
  fibre: 0,
};

/** Average nutrition of one dinner serving across the planned week. */
export function averageNutritionPerServing(plan: WeekPlan, catalog: Catalog): NutritionPerServing {
  const recipes = plan.meals
    .map((meal) => catalog.recipes.find((r) => r.id === meal.recipeId))
    .filter((recipe): recipe is NonNullable<typeof recipe> => Boolean(recipe));

  if (recipes.length === 0) return EMPTY_NUTRITION;

  const sum = recipes.reduce<NutritionPerServing>(
    (acc, recipe) => ({
      calories: acc.calories + recipe.nutritionPerServing.calories,
      protein: acc.protein + recipe.nutritionPerServing.protein,
      carbs: acc.carbs + recipe.nutritionPerServing.carbs,
      fat: acc.fat + recipe.nutritionPerServing.fat,
      fibre: acc.fibre + recipe.nutritionPerServing.fibre,
    }),
    { ...EMPTY_NUTRITION }
  );

  return {
    calories: Math.round(sum.calories / recipes.length),
    protein: Math.round(sum.protein / recipes.length),
    carbs: Math.round(sum.carbs / recipes.length),
    fat: Math.round(sum.fat / recipes.length),
    fibre: Math.round(sum.fibre / recipes.length),
  };
}

/** Share of calories from each macro, as whole percentages summing to 100. */
export function macroSplit(nutrition: NutritionPerServing): {
  protein: number;
  carbs: number;
  fat: number;
} {
  const proteinKcal = nutrition.protein * 4;
  const carbsKcal = nutrition.carbs * 4;
  const fatKcal = nutrition.fat * 9;
  const total = proteinKcal + carbsKcal + fatKcal;
  if (total <= 0) return { protein: 0, carbs: 0, fat: 0 };

  const protein = Math.round((proteinKcal / total) * 100);
  const carbs = Math.round((carbsKcal / total) * 100);
  // Absorb rounding drift into fat so the three always add to exactly 100.
  return { protein, carbs, fat: 100 - protein - carbs };
}
