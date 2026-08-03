import { useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { OnboardingStep } from '@/components/OnboardingStep';
import { SelectCard } from '@/components/SelectCard';
import { Stepper } from '@/components/Stepper';
import { HOUSEHOLD_OPTIONS } from '@/domain/preferences';
import { useHerbiStore } from '@/store/useHerbiStore';
import { colors, spacing, typography } from '@/theme/theme';

const TOTAL_STEPS = 7;

export default function HouseholdStep() {
  const router = useRouter();
  const householdSize = useHerbiStore((state) => state.preferences.householdSize);
  const dinnersPerWeek = useHerbiStore((state) => state.preferences.dinnersPerWeek);
  const setPreferences = useHerbiStore((state) => state.setPreferences);

  return (
    <OnboardingStep
      testID="household-screen"
      step={1}
      totalSteps={TOTAL_STEPS}
      title="Who are you cooking for?"
      subtitle="Herbi scales every recipe and the shopping list to match."
      onPrimary={() => router.push('/onboarding/diet')}
    >
      {HOUSEHOLD_OPTIONS.map((size) => (
        <SelectCard
          key={size}
          testID={`household-${size}`}
          label={size === 1 ? 'Just me' : `${size} people`}
          blurb={size === 1 ? 'Recipes scaled down to one' : `Every recipe cooked for ${size}`}
          emoji={size === 1 ? '🙂' : '👪'}
          selected={householdSize === size}
          onPress={() => setPreferences({ householdSize: size })}
        />
      ))}

      <View style={styles.divider}>
        <Text style={styles.dividerText}>How many dinners should Herbi plan?</Text>
      </View>
      <Stepper
        testID="dinners-stepper"
        label="Dinners a week"
        value={dinnersPerWeek}
        min={1}
        max={7}
        onChange={(value) => setPreferences({ dinnersPerWeek: value })}
      />
    </OnboardingStep>
  );
}

const styles = StyleSheet.create({
  divider: { marginTop: spacing.lg },
  dividerText: { ...typography.bodyStrong, color: colors.text },
});
