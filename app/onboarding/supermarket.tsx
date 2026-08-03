import { useRouter } from 'expo-router';

import { OnboardingStep } from '@/components/OnboardingStep';
import { SelectCard } from '@/components/SelectCard';
import { SUPERMARKETS } from '@/data/supermarkets';
import { useHerbiStore } from '@/store/useHerbiStore';

function priceBlurb(priceIndex: number): string {
  if (priceIndex <= 0.9) return 'Precios bajos, lista ordenada por sus pasillos';
  if (priceIndex >= 1.15) return 'Precios altos, lista ordenada por sus pasillos';
  return 'Precios medios, lista ordenada por sus pasillos';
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
      title="¿Dónde compras?"
      subtitle="Esto fija tus precios y el orden de la lista de la compra."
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
