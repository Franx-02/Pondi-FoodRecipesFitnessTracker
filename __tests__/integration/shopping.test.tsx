import { act, screen, userEvent, waitFor } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';

import { formatMoney } from '@/domain/pricing';
import { resetHerbiStoreForTests, selectShoppingList, useHerbiStore } from '@/store/useHerbiStore';

const store = () => useHerbiStore.getState();

beforeEach(() => {
  resetHerbiStoreForTests();
  act(() => {
    store().setPreferences({ appliances: ['hob', 'oven', 'air-fryer', 'slow-cooker'] });
    store().completeOnboarding();
  });
});

async function renderShopping() {
  const user = userEvent.setup();
  renderRouter('app', { initialUrl: '/shopping' });
  await waitFor(() => expect(screen.getByTestId('shopping-screen')).toBeOnTheScreen());
  return user;
}

describe('the shopping list', () => {
  it('groups everything into aisles', async () => {
    await renderShopping();
    for (const aisle of selectShoppingList(store()).aisles) {
      expect(screen.getByTestId(`aisle-${aisle.aisle}`)).toBeOnTheScreen();
    }
  });

  it('lists every ingredient the week needs', async () => {
    await renderShopping();
    const lines = selectShoppingList(store()).aisles.flatMap((aisle) => aisle.lines);
    expect(lines.length).toBeGreaterThan(0);
    for (const line of lines) {
      expect(screen.getByTestId(`shopping-item-${line.ingredientId}`)).toBeOnTheScreen();
    }
  });

  it('shows the total that matches the plan', async () => {
    await renderShopping();
    expect(screen.getByTestId('shopping-total')).toHaveTextContent(
      formatMoney(selectShoppingList(store()).total)
    );
  });

  it('reprices when the supermarket changes', async () => {
    await renderShopping();
    act(() => {
      store().setPreferences({ supermarketId: 'waitrose' });
    });
    const dear = selectShoppingList(store()).total;
    await waitFor(() =>
      expect(screen.getByTestId('shopping-total')).toHaveTextContent(formatMoney(dear))
    );

    act(() => {
      store().setPreferences({ supermarketId: 'aldi' });
    });
    const cheap = selectShoppingList(store()).total;
    expect(cheap).toBeLessThan(dear);
    await waitFor(() =>
      expect(screen.getByTestId('shopping-total')).toHaveTextContent(formatMoney(cheap))
    );
  });
});

describe('ticking items off', () => {
  it('checks an item and remembers it', async () => {
    const user = await renderShopping();
    const line = selectShoppingList(store()).aisles[0]!.lines[0]!;

    await user.press(screen.getByTestId(`shopping-item-${line.ingredientId}`));

    expect(store().checkedIngredientIds).toContain(line.ingredientId);
    await waitFor(() =>
      expect(screen.getByTestId(`shopping-item-${line.ingredientId}`)).toBeChecked()
    );
  });

  it('unchecks on a second press', async () => {
    const user = await renderShopping();
    const line = selectShoppingList(store()).aisles[0]!.lines[0]!;
    const item = () => screen.getByTestId(`shopping-item-${line.ingredientId}`);

    await user.press(item());
    await user.press(item());

    expect(store().checkedIngredientIds).not.toContain(line.ingredientId);
  });

  it('counts down what is left to grab', async () => {
    const user = await renderShopping();
    const total = selectShoppingList(store()).itemCount;
    expect(screen.getByText(new RegExp(`${total} left to grab`))).toBeOnTheScreen();

    const line = selectShoppingList(store()).aisles[0]!.lines[0]!;
    await user.press(screen.getByTestId(`shopping-item-${line.ingredientId}`));

    await waitFor(() =>
      expect(screen.getByText(new RegExp(`${total - 1} left to grab`))).toBeOnTheScreen()
    );
  });

  it('clears every tick at once', async () => {
    const user = await renderShopping();
    const lines = selectShoppingList(store()).aisles[0]!.lines;
    for (const line of lines) {
      await user.press(screen.getByTestId(`shopping-item-${line.ingredientId}`));
    }
    expect(store().checkedIngredientIds.length).toBe(lines.length);

    await user.press(screen.getByTestId('clear-checked'));

    expect(store().checkedIngredientIds).toEqual([]);
  });
});

describe('with nothing planned', () => {
  it('offers to build a week instead of showing a blank list', async () => {
    act(() => {
      for (let day = 6; day >= 0; day--) store().clearDay(day);
    });

    const user = userEvent.setup();
    renderRouter('app', { initialUrl: '/shopping' });
    await waitFor(() => expect(screen.getByTestId('shopping-empty')).toBeOnTheScreen());

    await user.press(screen.getByTestId('shopping-empty-action'));

    await waitFor(() => expect(screen.getByTestId('shopping-total')).toBeOnTheScreen());
    expect(store().plan.meals.length).toBeGreaterThan(0);
  });
});
