import { act, screen, userEvent, waitFor } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';

import { CATALOG } from '@/data/catalog';
import { eligibleRecipes } from '@/domain/filters';
import { resetHerbiStoreForTests, useHerbiStore } from '@/store/useHerbiStore';

const store = () => useHerbiStore.getState();

beforeEach(() => {
  resetHerbiStoreForTests();
  act(() => {
    store().setPreferences({ appliances: ['hob', 'oven', 'air-fryer', 'slow-cooker'] });
    store().completeOnboarding();
  });
});

async function renderProfile() {
  const user = userEvent.setup();
  renderRouter('app', { initialUrl: '/profile' });
  await waitFor(() => expect(screen.getByTestId('profile-screen')).toBeOnTheScreen());
  return user;
}

describe('matching recipes', () => {
  it('reports how many recipes fit', async () => {
    await renderProfile();
    const matching = eligibleRecipes(CATALOG, store().preferences).length;
    expect(screen.getByTestId('matching-count')).toHaveTextContent(
      new RegExp(`^${matching} de ${CATALOG.recipes.length} recetas`)
    );
  });

  it('drops as the diet narrows', async () => {
    const user = await renderProfile();
    const before = eligibleRecipes(CATALOG, store().preferences).length;

    await user.press(screen.getByTestId('profile-diet-vegan'));

    const after = eligibleRecipes(CATALOG, store().preferences).length;
    expect(after).toBeLessThan(before);
    await waitFor(() =>
      expect(screen.getByTestId('matching-count')).toHaveTextContent(new RegExp(`^${after} de `))
    );
  });
});

describe('changing the diet', () => {
  it('rebuilds the plan so nothing forbidden is left on it', async () => {
    const user = await renderProfile();

    await user.press(screen.getByTestId('profile-diet-vegan'));

    expect(store().plan.meals.length).toBeGreaterThan(0);
    for (const meal of store().plan.meals) {
      const recipe = CATALOG.recipes.find((r) => r.id === meal.recipeId)!;
      expect(recipe.diets).toContain('vegan');
    }
  });
});

describe('dislikes and allergens', () => {
  it('removes meals containing a newly disliked ingredient', async () => {
    const user = await renderProfile();

    await user.press(screen.getByTestId('profile-dislike-mushroom'));

    expect(store().preferences.dislikedIngredientIds).toContain('mushroom');
    for (const meal of store().plan.meals) {
      const recipe = CATALOG.recipes.find((r) => r.id === meal.recipeId)!;
      expect(recipe.ingredients.map((line) => line.ingredientId)).not.toContain('mushroom');
    }
  });

  it('removes meals carrying a newly avoided allergen', async () => {
    const user = await renderProfile();

    await user.press(screen.getByTestId('profile-allergen-gluten'));

    expect(store().preferences.avoidedAllergens).toContain('gluten');
    for (const meal of store().plan.meals) {
      const recipe = CATALOG.recipes.find((r) => r.id === meal.recipeId)!;
      expect(recipe.allergens).not.toContain('gluten');
    }
  });
});

describe('appliances', () => {
  it('will not let the last appliance be turned off', async () => {
    act(() => {
      store().setPreferences({ appliances: ['hob'] });
    });
    const user = await renderProfile();

    await user.press(screen.getByTestId('profile-appliance-hob'));

    expect(store().preferences.appliances).toEqual(['hob']);
  });

  it('adds an appliance and widens the pool', async () => {
    act(() => {
      store().setPreferences({ appliances: ['hob'] });
    });
    const user = await renderProfile();
    const before = eligibleRecipes(CATALOG, store().preferences).length;

    await user.press(screen.getByTestId('profile-appliance-oven'));

    expect(eligibleRecipes(CATALOG, store().preferences).length).toBeGreaterThan(before);
  });
});

describe('shop and budget', () => {
  it('changes the supermarket', async () => {
    const user = await renderProfile();
    await user.press(screen.getByTestId('profile-supermarket-aldi'));
    expect(store().preferences.supermarketId).toBe('aldi');
  });

  it('steps the weekly budget', async () => {
    const user = await renderProfile();
    const before = store().preferences.weeklyBudget;
    await user.press(screen.getByTestId('profile-budget-plus'));
    expect(store().preferences.weeklyBudget).toBe(before + 5);
  });

  it('shortens the week and drops the extra days', async () => {
    const user = await renderProfile();
    const before = store().preferences.dinnersPerWeek;

    await user.press(screen.getByTestId('profile-dinners-minus'));

    expect(store().preferences.dinnersPerWeek).toBe(before - 1);
    expect(store().plan.meals.length).toBe(before - 1);
  });
});

describe('saved recipes', () => {
  it('lists a favourite and opens it', async () => {
    act(() => {
      store().toggleFavourite('carbonara');
    });
    const user = await renderProfile();

    expect(screen.getByTestId('favourite-carbonara')).toBeOnTheScreen();

    await user.press(screen.getByTestId('favourite-carbonara'));

    await waitFor(() => expect(screen.getByTestId('recipe-screen')).toBeOnTheScreen());
    expect(screen.getByTestId('recipe-title')).toHaveTextContent('Carbonara de bacon');
  });

  it('prompts when there are none', async () => {
    await renderProfile();
    expect(screen.getByText(/Toca el corazón en Descubrir/)).toBeOnTheScreen();
  });
});

describe('starting over', () => {
  it('wipes everything and returns to onboarding', async () => {
    const user = await renderProfile();

    await user.press(screen.getByTestId('reset-all'));

    await waitFor(() => expect(screen.getByTestId('welcome-screen')).toBeOnTheScreen());
    expect(store().onboardingComplete).toBe(false);
    expect(store().plan.meals).toEqual([]);
  });
});
