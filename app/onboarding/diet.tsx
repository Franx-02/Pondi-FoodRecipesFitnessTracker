import { useRouter } from 'expo-router';

import { OnboardingStep } from '@/components/OnboardingStep';
import { SelectCard } from '@/components/SelectCard';
import { DIET_OPTIONS } from '@/domain/preferences';
import { useHerbiStore } from '@/store/useHerbiStore';

export default function DietStep() {
  const router = useRouter();
  const diet = useHerbiStore((state) => state.preferences.diet);
  const setPreferences = useHerbiStore((state) => state.setPreferences);

  return (
    <OnboardingStep
      testID="diet-screen"
      step={2}
      totalSteps={7}
      title="How do you eat?"
      subtitle="Only recipes that match will ever reach your plan."
      onPrimary={() => router.push('/onboarding/allergens')}
    >
      {DIET_OPTIONS.map((option) => (
        <SelectCard
          key={option.id}
          testID={`diet-${option.id}`}
          label={option.label}
          blurb={option.blurb}
          emoji={option.emoji}
          selected={diet === option.id}
          onPress={() => setPreferences({ diet: option.id })}
        />
      ))}
    </OnboardingStep>
  );
}
