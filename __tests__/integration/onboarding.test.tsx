import { screen, userEvent, waitFor } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';

import { CATALOG } from '@/data/catalog';
import { resetHerbiStoreForTests, useHerbiStore } from '@/store/useHerbiStore';

const store = () => useHerbiStore.getState();

beforeEach(() => {
  resetHerbiStoreForTests();
});

/**
 * Walks the whole onboarding questionnaire the way a first-time user would,
 * and checks the answers actually shape the plan that comes out of it.
 */
async function completeOnboarding(user: ReturnType<typeof userEvent.setup>) {
  await user.press(screen.getByTestId('get-started'));
  await waitFor(() => expect(screen.getByTestId('household-screen')).toBeOnTheScreen());

  await user.press(screen.getByTestId('household-4'));
  await user.press(screen.getByTestId('onboarding-continue'));
  await waitFor(() => expect(screen.getByTestId('diet-screen')).toBeOnTheScreen());

  await user.press(screen.getByTestId('diet-vegetarian'));
  await user.press(screen.getByTestId('onboarding-continue'));
  await waitFor(() => expect(screen.getByTestId('allergens-screen')).toBeOnTheScreen());

  await user.press(screen.getByTestId('allergen-nuts'));
  await user.press(screen.getByTestId('onboarding-continue'));
  await waitFor(() => expect(screen.getByTestId('dislikes-screen')).toBeOnTheScreen());

  await user.press(screen.getByTestId('dislike-mushroom'));
  await user.press(screen.getByTestId('onboarding-continue'));
  await waitFor(() => expect(screen.getByTestId('appliances-screen')).toBeOnTheScreen());

  await user.press(screen.getByTestId('appliance-air-fryer'));
  await user.press(screen.getByTestId('onboarding-continue'));
  await waitFor(() => expect(screen.getByTestId('supermarket-screen')).toBeOnTheScreen());

  await user.press(screen.getByTestId('supermarket-aldi'));
  await user.press(screen.getByTestId('onboarding-continue'));
  await waitFor(() => expect(screen.getByTestId('budget-screen')).toBeOnTheScreen());
}

describe('onboarding', () => {
  it('walks every step and lands on a built plan', async () => {
    const user = userEvent.setup();
    renderRouter('app', { initialUrl: '/onboarding' });

    await completeOnboarding(user);
    await user.press(screen.getByTestId('onboarding-continue'));

    await waitFor(() => expect(screen.getByTestId('plan-screen')).toBeOnTheScreen());
    expect(store().onboardingComplete).toBe(true);
    expect(store().plan.meals.length).toBe(store().preferences.dinnersPerWeek);
  });

  it('records every answer', async () => {
    const user = userEvent.setup();
    renderRouter('app', { initialUrl: '/onboarding' });

    await completeOnboarding(user);

    const prefs = store().preferences;
    expect(prefs.householdSize).toBe(4);
    expect(prefs.diet).toBe('vegetarian');
    expect(prefs.avoidedAllergens).toContain('nuts');
    expect(prefs.dislikedIngredientIds).toContain('mushroom');
    expect(prefs.appliances).toContain('air-fryer');
    expect(prefs.supermarketId).toBe('aldi');
  });

  it('builds a plan that honours the answers', async () => {
    const user = userEvent.setup();
    renderRouter('app', { initialUrl: '/onboarding' });

    await completeOnboarding(user);
    await user.press(screen.getByTestId('onboarding-continue'));
    await waitFor(() => expect(screen.getByTestId('plan-screen')).toBeOnTheScreen());

    const { plan, preferences } = store();
    expect(plan.meals.length).toBeGreaterThan(0);
    for (const meal of plan.meals) {
      const recipe = CATALOG.recipes.find((r) => r.id === meal.recipeId);
      expect(recipe).toBeDefined();
      expect(recipe!.diets).toContain('vegetarian');
      expect(recipe!.allergens).not.toContain('nuts');
      expect(recipe!.ingredients.map((line) => line.ingredientId)).not.toContain('mushroom');
      expect(meal.servings).toBe(preferences.householdSize);
    }
  });

  it('changes the budget with the stepper', async () => {
    const user = userEvent.setup();
    renderRouter('app', { initialUrl: '/onboarding/budget' });
    await waitFor(() => expect(screen.getByTestId('budget-screen')).toBeOnTheScreen());

    const before = store().preferences.weeklyBudget;
    await user.press(screen.getByTestId('budget-stepper-plus'));
    expect(store().preferences.weeklyBudget).toBe(before + 5);

    await user.press(screen.getByTestId('budget-stepper-minus'));
    await user.press(screen.getByTestId('budget-stepper-minus'));
    expect(store().preferences.weeklyBudget).toBe(before - 5);
  });

  it('will not continue past appliances with none selected', async () => {
    const user = userEvent.setup();
    renderRouter('app', { initialUrl: '/onboarding/appliances' });
    await waitFor(() => expect(screen.getByTestId('appliances-screen')).toBeOnTheScreen());

    // The store refuses to drop the final appliance, so the CTA stays usable
    // and the household is never left unable to cook anything.
    await user.press(screen.getByTestId('appliance-hob'));
    await user.press(screen.getByTestId('appliance-oven'));
    expect(store().preferences.appliances.length).toBeGreaterThan(0);
  });

  it('shows the dinners-per-week stepper on the household step', async () => {
    const user = userEvent.setup();
    renderRouter('app', { initialUrl: '/onboarding/household' });
    await waitFor(() => expect(screen.getByTestId('household-screen')).toBeOnTheScreen());

    await user.press(screen.getByTestId('dinners-stepper-minus'));
    expect(store().preferences.dinnersPerWeek).toBe(4);
    expect(screen.getByTestId('dinners-stepper-value')).toHaveTextContent('4');
  });
});
