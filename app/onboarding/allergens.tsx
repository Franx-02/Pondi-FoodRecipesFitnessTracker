import { useRouter } from 'expo-router';

import { OnboardingStep } from '@/components/OnboardingStep';
import { SelectCard } from '@/components/SelectCard';
import { ALLERGEN_OPTIONS } from '@/domain/preferences';
import { useHerbiStore } from '@/store/useHerbiStore';

export default function AllergensStep() {
  const router = useRouter();
  const avoided = useHerbiStore((state) => state.preferences.avoidedAllergens);
  const toggleAllergen = useHerbiStore((state) => state.toggleAllergen);

  return (
    <OnboardingStep
      testID="allergens-screen"
      step={3}
      totalSteps={7}
      title="Anything to avoid?"
      subtitle="Pick as many as you need, or skip straight past."
      primaryLabel={avoided.length === 0 ? 'None of these' : 'Continue'}
      onPrimary={() => router.push('/onboarding/dislikes')}
    >
      {ALLERGEN_OPTIONS.map((option) => (
        <SelectCard
          key={option.id}
          testID={`allergen-${option.id}`}
          label={option.label}
          selected={avoided.includes(option.id)}
          onPress={() => toggleAllergen(option.id)}
        />
      ))}
    </OnboardingStep>
  );
}
