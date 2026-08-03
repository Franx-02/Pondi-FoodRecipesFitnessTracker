import { CATALOG } from '@/data/catalog';
import { isEligible } from '@/domain/filters';
import {
  resetHerbiStoreForTests,
  selectBudget,
  selectShoppingList,
  selectSupermarket,
  useHerbiStore,
} from '@/store/useHerbiStore';

const store = () => useHerbiStore.getState();

function plannedRecipes() {
  return store()
    .plan.meals.map((meal) => CATALOG.recipes.find((r) => r.id === meal.recipeId))
    .filter((recipe): recipe is NonNullable<typeof recipe> => Boolean(recipe));
}

beforeEach(() => {
  resetHerbiStoreForTests();
  // Give the household every appliance so the pool is not the thing under test.
  store().setPreferences({ appliances: ['hob', 'oven', 'air-fryer', 'slow-cooker'] });
});

describe('preferences', () => {
  it('starts with sensible defaults and an empty plan', () => {
    resetHerbiStoreForTests();
    expect(store().onboardingComplete).toBe(false);
    expect(store().plan.meals).toEqual([]);
    expect(store().preferences.diet).toBe('omnivore');
  });

  it('merges a patch', () => {
    store().setPreferences({ weeklyBudget: 90 });
    expect(store().preferences.weeklyBudget).toBe(90);
    expect(store().preferences.diet).toBe('omnivore');
  });

  it('normalises what it is given', () => {
    store().setPreferences({ householdSize: 99 });
    expect(store().preferences.householdSize).toBe(12);
  });

  it('toggles dislikes on and off', () => {
    store().toggleDislike('mushroom');
    expect(store().preferences.dislikedIngredientIds).toContain('mushroom');
    store().toggleDislike('mushroom');
    expect(store().preferences.dislikedIngredientIds).not.toContain('mushroom');
  });

  it('toggles allergens on and off', () => {
    store().toggleAllergen('nuts');
    expect(store().preferences.avoidedAllergens).toEqual(['nuts']);
    store().toggleAllergen('nuts');
    expect(store().preferences.avoidedAllergens).toEqual([]);
  });

  it('toggles appliances but refuses to remove the last one', () => {
    store().setPreferences({ appliances: ['hob'] });
    store().toggleAppliance('hob');
    expect(store().preferences.appliances).toEqual(['hob']);

    store().toggleAppliance('oven');
    expect(store().preferences.appliances).toEqual(['hob', 'oven']);
  });
});

describe('plan generation', () => {
  it('builds a week and marks onboarding complete', () => {
    store().completeOnboarding();
    expect(store().onboardingComplete).toBe(true);
    expect(store().plan.meals).toHaveLength(store().preferences.dinnersPerWeek);
  });

  it('produces a different week each time it regenerates', () => {
    store().regeneratePlan();
    const first = store().plan.meals.map((meal) => meal.recipeId);
    store().regeneratePlan();
    expect(store().plan.meals.map((meal) => meal.recipeId)).not.toEqual(first);
  });

  it('clears ticked-off shopping items when the week changes', () => {
    store().regeneratePlan();
    store().toggleChecked('onion');
    expect(store().checkedIngredientIds).toEqual(['onion']);
    store().regeneratePlan();
    expect(store().checkedIngredientIds).toEqual([]);
  });

  it('remembers what has been planned', () => {
    store().regeneratePlan();
    for (const meal of store().plan.meals) {
      expect(store().cookedRecipeIds).toContain(meal.recipeId);
    }
  });
});

describe('editing the week', () => {
  beforeEach(() => store().regeneratePlan());

  it('swaps a single day', () => {
    const before = store().plan.meals.find((meal) => meal.dayIndex === 0)?.recipeId;
    store().swapDay(0);
    expect(store().plan.meals.find((meal) => meal.dayIndex === 0)?.recipeId).not.toBe(before);
    expect(store().plan.meals).toHaveLength(store().preferences.dinnersPerWeek);
  });

  it('clears a day', () => {
    store().clearDay(1);
    expect(store().plan.meals.some((meal) => meal.dayIndex === 1)).toBe(false);
  });

  /** A recipe the generated week does not already contain. */
  function unplannedRecipeId(): string {
    const planned = new Set(store().plan.meals.map((meal) => meal.recipeId));
    const candidate = CATALOG.recipes.find((recipe) => !planned.has(recipe.id));
    if (!candidate) throw new Error('every recipe is on the plan');
    return candidate.id;
  }

  it('assigns a chosen recipe to a day', () => {
    const recipeId = unplannedRecipeId();
    store().clearDay(2);
    store().assignRecipe(2, recipeId);
    expect(store().plan.meals.find((meal) => meal.dayIndex === 2)?.recipeId).toBe(recipeId);
  });

  it('adds to the first free day', () => {
    const recipeId = unplannedRecipeId();
    store().clearDay(3);
    expect(store().addToFirstFreeDay(recipeId)).toBe(3);
    expect(store().plan.meals.find((meal) => meal.dayIndex === 3)?.recipeId).toBe(recipeId);
  });

  it('refuses to add a recipe already on the plan', () => {
    const existing = store().plan.meals[0]!.recipeId;
    store().clearDay(4);
    expect(store().addToFirstFreeDay(existing)).toBeUndefined();
  });

  it('returns undefined when the week is full', () => {
    expect(store().addToFirstFreeDay(unplannedRecipeId())).toBeUndefined();
  });

  it('changes the servings for one day only', () => {
    store().setDayServings(0, 6);
    expect(store().plan.meals.find((meal) => meal.dayIndex === 0)?.servings).toBe(6);
    expect(store().plan.meals.find((meal) => meal.dayIndex === 1)?.servings).toBe(
      store().preferences.householdSize
    );
  });
});

describe('preference changes reconcile the plan', () => {
  beforeEach(() => store().regeneratePlan());

  it('replaces meals a stricter diet forbids', () => {
    store().setPreferences({ diet: 'vegan' });
    for (const recipe of plannedRecipes()) {
      expect(recipe.diets).toContain('vegan');
    }
  });

  it('replaces meals containing a newly disliked ingredient', () => {
    const ingredientId = plannedRecipes()[0]!.ingredients[0]!.ingredientId;
    store().toggleDislike(ingredientId);
    for (const recipe of plannedRecipes()) {
      expect(recipe.ingredients.map((line) => line.ingredientId)).not.toContain(ingredientId);
    }
  });

  it('shortens the week when fewer dinners are wanted', () => {
    store().setPreferences({ dinnersPerWeek: 2 });
    expect(store().plan.meals).toHaveLength(2);
  });

  it('leaves every remaining meal eligible', () => {
    store().setPreferences({ diet: 'pescatarian', avoidedAllergens: ['gluten'] });
    for (const recipe of plannedRecipes()) {
      expect(isEligible(recipe, store().preferences, CATALOG.ingredients)).toBe(true);
    }
  });
});

describe('shopping and favourites', () => {
  beforeEach(() => store().regeneratePlan());

  it('ticks items off and back on', () => {
    store().toggleChecked('onion');
    expect(store().checkedIngredientIds).toEqual(['onion']);
    store().toggleChecked('onion');
    expect(store().checkedIngredientIds).toEqual([]);
  });

  it('clears every tick', () => {
    store().toggleChecked('onion');
    store().toggleChecked('garlic');
    store().clearChecked();
    expect(store().checkedIngredientIds).toEqual([]);
  });

  it('toggles favourites', () => {
    store().toggleFavourite('carbonara');
    expect(store().favouriteRecipeIds).toEqual(['carbonara']);
    store().toggleFavourite('carbonara');
    expect(store().favouriteRecipeIds).toEqual([]);
  });

  it('dismisses a recipe only once and can bring them all back', () => {
    store().dismissRecipe('carbonara');
    store().dismissRecipe('carbonara');
    expect(store().dismissedRecipeIds).toEqual(['carbonara']);
    store().resetDismissed();
    expect(store().dismissedRecipeIds).toEqual([]);
  });
});

describe('selectors', () => {
  beforeEach(() => store().regeneratePlan());

  it('resolves the chosen supermarket', () => {
    store().setPreferences({ supermarketId: 'aldi' });
    expect(selectSupermarket(store()).id).toBe('aldi');
  });

  it('falls back to the default for an unknown supermarket', () => {
    store().setPreferences({ supermarketId: 'not-a-shop' });
    expect(selectSupermarket(store()).id).toBe('mercadona');
  });

  it('derives a shopping list from the plan', () => {
    const list = selectShoppingList(store());
    expect(list.itemCount).toBeGreaterThan(0);
    expect(list.total).toBeGreaterThan(0);
  });

  it('derives a budget summary that matches the list total', () => {
    expect(selectBudget(store()).total).toBe(selectShoppingList(store()).total);
  });

  it('reprices when the supermarket changes', () => {
    store().setPreferences({ supermarketId: 'corte-ingles' });
    const dear = selectShoppingList(store()).total;
    store().setPreferences({ supermarketId: 'aldi' });
    expect(selectShoppingList(store()).total).toBeLessThan(dear);
  });
});

describe('resetAll', () => {
  it('returns everything to its starting state', () => {
    store().completeOnboarding();
    store().toggleFavourite('carbonara');
    store().toggleChecked('onion');

    store().resetAll();

    expect(store().onboardingComplete).toBe(false);
    expect(store().plan.meals).toEqual([]);
    expect(store().favouriteRecipeIds).toEqual([]);
    expect(store().checkedIngredientIds).toEqual([]);
    expect(store().preferences.diet).toBe('omnivore');
  });

  it('leaves the actions callable afterwards', () => {
    store().resetAll();
    expect(() => store().regeneratePlan()).not.toThrow();
    expect(store().plan.meals.length).toBeGreaterThan(0);
  });
});
