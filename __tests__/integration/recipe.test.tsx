import { act, screen, userEvent, waitFor } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';

import { CATALOG } from '@/data/catalog';
import { resolveSupermarket } from '@/data/supermarkets';
import { estimateRecipeCost, formatMoney } from '@/domain/pricing';
import { formatQuantity } from '@/domain/units';
import { resetHerbiStoreForTests, useHerbiStore } from '@/store/useHerbiStore';

const store = () => useHerbiStore.getState();
const CARBONARA = CATALOG.recipes.find((recipe) => recipe.id === 'carbonara')!;

beforeEach(() => {
  resetHerbiStoreForTests();
  act(() => {
    store().setPreferences({ appliances: ['hob', 'oven', 'air-fryer', 'slow-cooker'] });
  });
});

async function renderRecipe(id = 'carbonara') {
  const user = userEvent.setup();
  renderRouter('app', { initialUrl: `/recipe/${id}` });
  await waitFor(() => expect(screen.getByTestId('recipe-screen')).toBeOnTheScreen());
  return user;
}

describe('the recipe screen', () => {
  it('shows the title, ingredients and every method step', async () => {
    await renderRecipe();

    expect(screen.getByTestId('recipe-title')).toHaveTextContent(CARBONARA.title);
    for (const line of CARBONARA.ingredients) {
      expect(screen.getByTestId(`ingredient-${line.ingredientId}`)).toBeOnTheScreen();
    }
    for (let i = 0; i < CARBONARA.steps.length; i++) {
      expect(screen.getByTestId(`step-${i}`)).toBeOnTheScreen();
    }
  });

  it('shows the nutrition breakdown', async () => {
    await renderRecipe();
    expect(screen.getByTestId('nutrition-calories')).toHaveTextContent(
      `${CARBONARA.nutritionPerServing.calories}`
    );
    expect(screen.getByTestId('nutrition-protein')).toHaveTextContent(
      `${CARBONARA.nutritionPerServing.protein} g`
    );
  });

  it('prices the recipe at the chosen supermarket', async () => {
    await renderRecipe();
    const expected = estimateRecipeCost(
      CARBONARA,
      store().preferences.householdSize,
      resolveSupermarket(store().preferences.supermarketId),
      CATALOG.ingredients
    );
    expect(screen.getByTestId('recipe-cost')).toHaveTextContent(formatMoney(expected));
  });

  it('reprices when the household shops somewhere dearer', async () => {
    await renderRecipe();
    const before = screen.getByTestId('recipe-cost').props.children;

    act(() => {
      store().setPreferences({ supermarketId: 'corte-ingles' });
    });

    await waitFor(() =>
      expect(screen.getByTestId('recipe-cost').props.children).not.toBe(before)
    );
  });

  it('falls back gracefully for a recipe that does not exist', async () => {
    await renderRecipe('not-a-recipe');
    expect(screen.getByTestId('recipe-missing')).toBeOnTheScreen();
  });
});

describe('scaling the servings', () => {
  it('doubles the ingredient amounts', async () => {
    const user = await renderRecipe();
    const spaghetti = CARBONARA.ingredients.find((line) => line.ingredientId === 'spaghetti')!;

    // Starts at the household size of 2, which is the recipe's base.
    expect(screen.getByTestId('ingredient-spaghetti')).toHaveTextContent(
      new RegExp(`${formatQuantity(spaghetti.quantity, 'g')}$`)
    );

    await user.press(screen.getByTestId('recipe-servings-plus'));
    await user.press(screen.getByTestId('recipe-servings-plus'));

    await waitFor(() =>
      expect(screen.getByTestId('ingredient-spaghetti')).toHaveTextContent(
        new RegExp(`${formatQuantity(spaghetti.quantity * 2, 'g')}$`)
      )
    );
  });

  it('raises the cost with the servings', async () => {
    const user = await renderRecipe();
    const forTwo = estimateRecipeCost(
      CARBONARA,
      2,
      resolveSupermarket('mercadona'),
      CATALOG.ingredients
    );
    const forFour = estimateRecipeCost(
      CARBONARA,
      4,
      resolveSupermarket('mercadona'),
      CATALOG.ingredients
    );

    expect(screen.getByTestId('recipe-cost')).toHaveTextContent(formatMoney(forTwo));

    await user.press(screen.getByTestId('recipe-servings-plus'));
    await user.press(screen.getByTestId('recipe-servings-plus'));

    await waitFor(() =>
      expect(screen.getByTestId('recipe-cost')).toHaveTextContent(formatMoney(forFour))
    );
  });

  it('will not go below one serving', async () => {
    const user = await renderRecipe();
    await user.press(screen.getByTestId('recipe-servings-minus'));
    await user.press(screen.getByTestId('recipe-servings-minus'));
    await user.press(screen.getByTestId('recipe-servings-minus'));

    expect(screen.getByTestId('recipe-servings-value')).toHaveTextContent('1');
  });
});

describe('adding to the week', () => {
  it('puts the recipe on the first free day', async () => {
    const user = await renderRecipe();

    await user.press(screen.getByTestId('recipe-add'));

    expect(store().plan.meals.find((meal) => meal.dayIndex === 0)?.recipeId).toBe('carbonara');
    await waitFor(() =>
      expect(screen.getByTestId('recipe-notice')).toHaveTextContent(/Añadida al lunes/)
    );
  });

  it('disables the button once it is on the plan', async () => {
    act(() => {
      store().assignRecipe(0, 'carbonara');
    });
    await renderRecipe();

    expect(screen.getByTestId('recipe-add')).toBeDisabled();
    expect(screen.getByTestId('recipe-add')).toHaveTextContent(/Ya está en tu plan/);
  });

  it('says the week is full when there is nowhere to put it', async () => {
    act(() => {
      store().completeOnboarding();
    });
    // Pick something the generated week does not already contain.
    const planned = new Set(store().plan.meals.map((meal) => meal.recipeId));
    const spare = CATALOG.recipes.find((recipe) => !planned.has(recipe.id))!;

    const user = await renderRecipe(spare.id);
    await user.press(screen.getByTestId('recipe-add'));

    await waitFor(() =>
      expect(screen.getByTestId('recipe-notice')).toHaveTextContent(/Tu semana está completa/)
    );
  });
});

describe('saving a recipe', () => {
  it('toggles the heart and keeps it', async () => {
    const user = await renderRecipe();

    await user.press(screen.getByTestId('recipe-favourite'));
    expect(store().favouriteRecipeIds).toEqual(['carbonara']);

    await user.press(screen.getByTestId('recipe-favourite'));
    expect(store().favouriteRecipeIds).toEqual([]);
  });
});
