import { useRouter } from 'expo-router';

import { OnboardingStep } from '@/components/OnboardingStep';
import { SelectCard } from '@/components/SelectCard';
import { SUPERMARKETS } from '@/data/supermarkets';
import { useHerbiStore } from '@/store/useHerbiStore';

function priceBlurb(priceIndex: number): string {
  if (priceIndex <= 0.9) return 'Budget prices, list ordered for their aisles';
  if (priceIndex >= 1.15) return 'Premium prices, list ordered for their aisles';
  return 'Mid-market prices, list ordered for their aisles';
}

export default function SupermarketStep() {
  const router = useRouter();
  const supermarketId = useHerbiStore((state) => state.preferences.supermarketId);
  const setPreferences = useHerbiStore((state) => state.setPreferences);

  return (
    <OnboardingStep
      testID="supermarket-screen"
      step={6}
      totalSteps={7}
      title="Where do you shop?"
      subtitle="This sets your prices and the order of your shopping list."
      onPrimary={() => router.push('/onboarding/budget')}
    >
      {SUPERMARKETS.map((supermarket) => (
        <SelectCard
          key={supermarket.id}
          testID={`supermarket-${supermarket.id}`}
          label={supermarket.name}
          blurb={priceBlurb(supermarket.priceIndex)}
          emoji="🛒"
          selected={supermarketId === supermarket.id}
          onPress={() => setPreferences({ supermarketId: supermarket.id })}
        />
      ))}
    </OnboardingStep>
  );
}
