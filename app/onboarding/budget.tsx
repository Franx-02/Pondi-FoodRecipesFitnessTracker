import { useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { OnboardingStep } from '@/components/OnboardingStep';
import { Stepper } from '@/components/Stepper';
import { resolveSupermarket } from '@/data/supermarkets';
import { formatMoney } from '@/domain/pricing';
import { useHerbiStore } from '@/store/useHerbiStore';
import { colors, radius, spacing, typography } from '@/theme/theme';

export default function BudgetStep() {
  const router = useRouter();
  const preferences = useHerbiStore((state) => state.preferences);
  const setPreferences = useHerbiStore((state) => state.setPreferences);
  const completeOnboarding = useHerbiStore((state) => state.completeOnboarding);

  const supermarket = resolveSupermarket(preferences.supermarketId);
  const totalServings = preferences.householdSize * preferences.dinnersPerWeek;
  const perServing = totalServings > 0 ? preferences.weeklyBudget / totalServings : 0;

  const finish = () => {
    completeOnboarding();
    router.replace('/(tabs)');
  };

  return (
    <OnboardingStep
      testID="budget-screen"
      step={7}
      totalSteps={7}
      title="What's your weekly budget?"
      subtitle={`Herbi keeps your ${supermarket.name} shop under this figure.`}
      primaryLabel="Build my plan"
      onPrimary={finish}
    >
      <View style={styles.card}>
        <Text testID="budget-value" style={styles.amount}>
          {formatMoney(preferences.weeklyBudget)}
        </Text>
        <Text style={styles.perServing}>
          {formatMoney(perServing)} a serving across {totalServings}{' '}
          {totalServings === 1 ? 'serving' : 'servings'}
        </Text>
      </View>

      <Stepper
        testID="budget-stepper"
        label="Weekly budget"
        value={preferences.weeklyBudget}
        min={10}
        max={200}
        step={5}
        formatValue={(value) => formatMoney(value)}
        onChange={(value) => setPreferences({ weeklyBudget: value })}
      />

      <Text style={styles.hint}>
        If a week comes out over budget, Herbi swaps the priciest dinner for something cheaper that
        still fits your preferences.
      </Text>
    </OnboardingStep>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.xl,
    alignItems: 'center',
    gap: spacing.xs,
  },
  amount: { ...typography.display, fontSize: 42, color: colors.primary },
  perServing: { ...typography.caption, color: colors.textMuted },
  hint: { ...typography.caption, color: colors.textMuted, lineHeight: 19, marginTop: spacing.sm },
});
