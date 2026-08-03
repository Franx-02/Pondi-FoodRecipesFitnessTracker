import { act, screen, userEvent, waitFor } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';

import { CATALOG } from '@/data/catalog';
import { resetHerbiStoreForTests, useHerbiStore } from '@/store/useHerbiStore';

const store = () => useHerbiStore.getState();

beforeEach(() => {
  resetHerbiStoreForTests();
  act(() => {
    store().setPreferences({ appliances: ['hob', 'oven', 'air-fryer', 'slow-cooker'] });
    store().completeOnboarding();
  });
});

async function renderDiscover() {
  const user = userEvent.setup();
  renderRouter('app', { initialUrl: '/discover' });
  await waitFor(() => expect(screen.getByTestId('discover-screen')).toBeOnTheScreen());
  return user;
}

describe('the deck', () => {
  it('shows a card to browse', async () => {
    await renderDiscover();
    expect(screen.getByTestId('discover-card')).toBeOnTheScreen();
    expect(screen.getByTestId('discover-title')).toBeOnTheScreen();
  });

  it('never offers something already on the plan', async () => {
    await renderDiscover();
    const plannedTitles = store()
      .plan.meals.map((meal) => CATALOG.recipes.find((r) => r.id === meal.recipeId)?.title)
      .filter(Boolean);
    expect(plannedTitles.length).toBeGreaterThan(0);
    expect(plannedTitles).not.toContain(screen.getByTestId('discover-title').props.children);
  });

  it('only offers recipes that fit the diet', async () => {
    act(() => {
      store().setPreferences({ diet: 'vegan' });
    });
    await renderDiscover();

    const title = screen.getByTestId('discover-title').props.children as string;
    const recipe = CATALOG.recipes.find((r) => r.title === title);
    expect(recipe).toBeDefined();
    expect(recipe!.diets).toContain('vegan');
  });
});

describe('skipping', () => {
  it('moves on to the next dinner', async () => {
    const user = await renderDiscover();
    const first = screen.getByTestId('discover-title').props.children;

    await user.press(screen.getByTestId('discover-skip'));

    await waitFor(() =>
      expect(screen.getByTestId('discover-title').props.children).not.toBe(first)
    );
  });

  it('remembers what was skipped so it stops appearing', async () => {
    const user = await renderDiscover();
    await user.press(screen.getByTestId('discover-skip'));
    expect(store().dismissedRecipeIds).toHaveLength(1);

    const skipped = store().dismissedRecipeIds[0];
    await user.press(screen.getByTestId('discover-skip'));
    expect(store().dismissedRecipeIds).toHaveLength(2);
    expect(store().dismissedRecipeIds[0]).toBe(skipped);
  });
});

describe('adding to the week', () => {
  it('fills the first free day', async () => {
    act(() => {
      store().clearDay(2);
    });
    const user = await renderDiscover();

    await user.press(screen.getByTestId('discover-add'));

    expect(store().plan.meals.some((meal) => meal.dayIndex === 2)).toBe(true);
    await waitFor(() =>
      expect(screen.getByTestId('discover-notice')).toHaveTextContent(/se ha añadido a tu semana/)
    );
  });

  it('says so when the week is already full', async () => {
    const user = await renderDiscover();

    await user.press(screen.getByTestId('discover-add'));

    await waitFor(() =>
      expect(screen.getByTestId('discover-notice')).toHaveTextContent(/Tu semana está completa/)
    );
  });
});

describe('saving a favourite', () => {
  it('toggles the heart', async () => {
    const user = await renderDiscover();
    expect(store().favouriteRecipeIds).toEqual([]);

    await user.press(screen.getByTestId('discover-favourite'));
    expect(store().favouriteRecipeIds).toHaveLength(1);

    await user.press(screen.getByTestId('discover-favourite'));
    expect(store().favouriteRecipeIds).toEqual([]);
  });
});

describe('opening a card', () => {
  it('goes through to the full recipe', async () => {
    const user = await renderDiscover();
    const title = screen.getByTestId('discover-title').props.children;

    await user.press(screen.getByTestId('discover-open'));

    await waitFor(() => expect(screen.getByTestId('recipe-screen')).toBeOnTheScreen());
    expect(screen.getByTestId('recipe-title')).toHaveTextContent(title as string);
  });
});

describe('when the deck runs out', () => {
  it('offers to bring the skipped meals back', async () => {
    act(() => {
      // Everything either planned or already skipped leaves nothing to show.
      for (const recipe of CATALOG.recipes) store().dismissRecipe(recipe.id);
    });
    const user = await renderDiscover();

    expect(screen.getByTestId('discover-empty')).toBeOnTheScreen();

    await user.press(screen.getByTestId('discover-empty-action'));

    expect(store().dismissedRecipeIds).toEqual([]);
    await waitFor(() => expect(screen.getByTestId('discover-card')).toBeOnTheScreen());
  });
});
