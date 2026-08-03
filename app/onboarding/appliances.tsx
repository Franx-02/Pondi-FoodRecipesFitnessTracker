import { useRouter } from 'expo-router';
import { StyleSheet, Text } from 'react-native';

import { OnboardingStep } from '@/components/OnboardingStep';
import { SelectCard } from '@/components/SelectCard';
import { APPLIANCE_OPTIONS } from '@/domain/preferences';
import { useHerbiStore } from '@/store/useHerbiStore';
import { colors, spacing, typography } from '@/theme/theme';

export default function AppliancesStep() {
  const router = useRouter();
  const appliances = useHerbiStore((state) => state.preferences.appliances);
  const toggleAppliance = useHerbiStore((state) => state.toggleAppliance);

  return (
    <OnboardingStep
      testID="appliances-screen"
      step={5}
      totalSteps={7}
      title="¿Con qué cocinas?"
      subtitle="Herbi solo sugiere platos que puedas hacer de verdad."
      primaryDisabled={appliances.length === 0}
      onPrimary={() => router.push('/onboarding/supermarket')}
    >
      {APPLIANCE_OPTIONS.map((option) => (
        <SelectCard
          key={option.id}
          testID={`appliance-${option.id}`}
          label={option.label}
          emoji={option.emoji}
          selected={appliances.includes(option.id)}
          onPress={() => toggleAppliance(option.id)}
        />
      ))}
      <Text style={styles.hint}>Elige al menos uno. Lo habitual es empezar con fuegos y horno.</Text>
    </OnboardingStep>
  );
}

const styles = StyleSheet.create({
  hint: { ...typography.caption, color: colors.textMuted, marginTop: spacing.sm },
});
