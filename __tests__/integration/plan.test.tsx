import { act, screen, userEvent, waitFor } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';

import { CATALOG } from '@/data/catalog';
import { formatMoney } from '@/domain/pricing';
import { resetHerbiStoreForTests, selectShoppingList, useHerbiStore } from '@/store/useHerbiStore';

const store = () => useHerbiStore.getState();

function setUp() {
  resetHerbiStoreForTests();
  act(() => {
    store().setPreferences({ appliances: ['hob', 'oven', 'air-fryer', 'slow-cooker'] });
    store().completeOnboarding();
  });
}

beforeEach(setUp);

async function renderPlan() {
  const user = userEvent.setup();
  renderRouter('app', { initialUrl: '/' });
  await waitFor(() => expect(screen.getByTestId('plan-screen')).toBeOnTheScreen());
  return user;
}

describe('the week view', () => {
  it('shows a card for every planned dinner', async () => {
    await renderPlan();
    for (let day = 0; day < store().preferences.dinnersPerWeek; day++) {
      expect(screen.getByTestId(`day-card-${day}`)).toBeOnTheScreen();
    }
  });

  it('shows each dinner’s title', async () => {
    await renderPlan();
    for (const meal of store().plan.meals) {
      const recipe = CATALOG.recipes.find((r) => r.id === meal.recipeId)!;
      expect(screen.getByTestId(`day-title-${meal.dayIndex}`)).toHaveTextContent(recipe.title);
    }
  });

  it('shows the running shop total against the budget', async () => {
    await renderPlan();
    expect(screen.getByTestId('budget-bar')).toBeOnTheScreen();
    expect(screen.getByTestId('budget-total')).toHaveTextContent(/^\d+,\d{2} €$/);
  });
});

describe('swapping a dinner', () => {
  it('replaces just that day', async () => {
    const user = await renderPlan();
    const before = store().plan.meals.map((meal) => meal.recipeId);

    await user.press(screen.getByTestId('day-swap-1'));

    const after = store().plan.meals.map((meal) => meal.recipeId);
    expect(after[1]).not.toBe(before[1]);
    expect(after[0]).toBe(before[0]);
    expect(after[2]).toBe(before[2]);
  });

  it('updates the card on screen', async () => {
    const user = await renderPlan();
    const before = screen.getByTestId('day-title-1').props.children;

    await user.press(screen.getByTestId('day-swap-1'));

    await waitFor(() =>
      expect(screen.getByTestId('day-title-1').props.children).not.toBe(before)
    );
  });

  it('keeps the displayed total in step with the new plan', async () => {
    const user = await renderPlan();
    await user.press(screen.getByTestId('day-swap-0'));

    await waitFor(() => {
      const expected = formatMoney(selectShoppingList(store()).total);
      expect(screen.getByTestId('budget-total')).toHaveTextContent(expected);
    });
  });
});

describe('removing a dinner', () => {
  it('leaves an empty slot that invites you to add one', async () => {
    const user = await renderPlan();
    await user.press(screen.getByTestId('day-remove-2'));

    await waitFor(() => expect(screen.getByTestId('day-empty-2')).toBeOnTheScreen());
    expect(screen.queryByTestId('day-card-2')).not.toBeOnTheScreen();
    expect(store().plan.meals.some((meal) => meal.dayIndex === 2)).toBe(false);
  });

  it('shows the empty state once the whole week is cleared', async () => {
    const user = await renderPlan();
    for (let day = store().preferences.dinnersPerWeek - 1; day >= 0; day--) {
      await user.press(screen.getByTestId(`day-remove-${day}`));
    }
    await waitFor(() => expect(screen.getByTestId('plan-empty')).toBeOnTheScreen());
  });
});

describe('rebuilding the week', () => {
  it('produces a different set of dinners', async () => {
    const user = await renderPlan();
    const before = store().plan.meals.map((meal) => meal.recipeId);

    await user.press(screen.getByTestId('regenerate-plan'));

    expect(store().plan.meals.map((meal) => meal.recipeId)).not.toEqual(before);
  });

  it('refills a week that had been emptied', async () => {
    const user = await renderPlan();
    await user.press(screen.getByTestId('day-remove-0'));
    await waitFor(() => expect(screen.getByTestId('day-empty-0')).toBeOnTheScreen());

    await user.press(screen.getByTestId('regenerate-plan'));

    await waitFor(() => expect(screen.getByTestId('day-card-0')).toBeOnTheScreen());
  });
});

describe('opening a recipe from the plan', () => {
  it('navigates to that recipe', async () => {
    const user = await renderPlan();
    const recipeId = store().plan.meals[0]!.recipeId;
    const recipe = CATALOG.recipes.find((r) => r.id === recipeId)!;

    await user.press(screen.getByTestId('day-open-0'));

    await waitFor(() => expect(screen.getByTestId('recipe-screen')).toBeOnTheScreen());
    expect(screen.getByTestId('recipe-title')).toHaveTextContent(recipe.title);
  });
});

describe('when nothing matches', () => {
  it('warns instead of showing an empty screen', async () => {
    act(() => {
      store().setPreferences({ appliances: ['microwave'] });
    });
    renderRouter('app', { initialUrl: '/' });
    await waitFor(() => expect(screen.getByTestId('plan-screen')).toBeOnTheScreen());

    expect(screen.getByText(/Ninguna receta encaja con tus preferencias/)).toBeOnTheScreen();
  });
});
