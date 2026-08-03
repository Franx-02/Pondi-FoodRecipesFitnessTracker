import { Redirect } from 'expo-router';

import { useHerbiStore } from '@/store/useHerbiStore';

/** Entry gate: straight to the plan once the household has been set up. */
export default function Index() {
  const onboardingComplete = useHerbiStore((state) => state.onboardingComplete);
  return <Redirect href={onboardingComplete ? '/(tabs)' : '/onboarding'} />;
}
