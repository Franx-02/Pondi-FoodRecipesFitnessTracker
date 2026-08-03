import { useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { Chip } from '@/components/Chip';
import { OnboardingStep } from '@/components/OnboardingStep';
import { COMMON_DISLIKES, INGREDIENTS } from '@/data/ingredients';
import { useHerbiStore } from '@/store/useHerbiStore';
import { colors, spacing, typography } from '@/theme/theme';

export default function DislikesStep() {
  const router = useRouter();
  const disliked = useHerbiStore((state) => state.preferences.dislikedIngredientIds);
  const toggleDislike = useHerbiStore((state) => state.toggleDislike);

  return (
    <OnboardingStep
      testID="dislikes-screen"
      step={4}
      totalSteps={7}
      title="Anything you just don't eat?"
      subtitle="Herbi will never put these in a recipe on your plan."
      primaryLabel={disliked.length === 0 ? "I'll eat anything" : `Continue (${disliked.length})`}
      onPrimary={() => router.push('/onboarding/appliances')}
    >
      <View style={styles.chips}>
        {COMMON_DISLIKES.map((id) => {
          const ingredient = INGREDIENTS[id];
          if (!ingredient) return null;
          return (
            <Chip
              key={id}
              testID={`dislike-${id}`}
              label={ingredient.name}
              selected={disliked.includes(id)}
              onPress={() => toggleDislike(id)}
            />
          );
        })}
      </View>
      <Text style={styles.hint}>You can change any of this later in your profile.</Text>
    </OnboardingStep>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  hint: { ...typography.caption, color: colors.textMuted, marginTop: spacing.md },
});
