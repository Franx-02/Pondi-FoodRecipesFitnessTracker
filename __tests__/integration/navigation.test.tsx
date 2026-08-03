import { act, screen, userEvent, waitFor } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';

import { resetHerbiStoreForTests, useHerbiStore } from '@/store/useHerbiStore';

const store = () => useHerbiStore.getState();

beforeEach(() => {
  resetHerbiStoreForTests();
});

describe('app entry', () => {
  it('sends a brand new user to onboarding', async () => {
    renderRouter('app', { initialUrl: '/' });
    await waitFor(() => expect(screen).toHavePathname('/onboarding'));
    expect(screen.getByTestId('welcome-screen')).toBeOnTheScreen();
  });

  it('sends a returning user straight to their plan', async () => {
    act(() => {
      store().completeOnboarding();
    });

    renderRouter('app', { initialUrl: '/' });
    await waitFor(() => expect(screen).toHavePathname('/'));
    expect(screen.getByTestId('plan-screen')).toBeOnTheScreen();
  });
});

describe('tab navigation', () => {
  beforeEach(() => {
    act(() => {
      store().completeOnboarding();
    });
  });

  it('moves between the four tabs', async () => {
    const user = userEvent.setup();
    renderRouter('app', { initialUrl: '/' });
    await waitFor(() => expect(screen.getByTestId('plan-screen')).toBeOnTheScreen());

    await user.press(screen.getByLabelText(/Discover/));
    await waitFor(() => expect(screen.getByTestId('discover-screen')).toBeOnTheScreen());

    await user.press(screen.getByLabelText(/Shopping/));
    await waitFor(() => expect(screen.getByTestId('shopping-screen')).toBeOnTheScreen());

    await user.press(screen.getByLabelText(/Profile/));
    await waitFor(() => expect(screen.getByTestId('profile-screen')).toBeOnTheScreen());

    await user.press(screen.getByLabelText(/Plan/));
    await waitFor(() => expect(screen.getByTestId('plan-screen')).toBeOnTheScreen());
  });
});
