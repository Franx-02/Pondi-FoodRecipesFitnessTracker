import { useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { AppButton } from '@/components/AppButton';
import { Chip } from '@/components/Chip';
import { NutritionRow } from '@/components/NutritionRow';
import { Screen } from '@/components/Screen';
import { SectionHeader } from '@/components/SectionHeader';
import { SelectCard } from '@/components/SelectCard';
import { Stepper } from '@/components/Stepper';
import { CATALOG } from '@/data/catalog';
import { COMMON_DISLIKES, INGREDIENTS } from '@/data/ingredients';
import { SUPERMARKETS } from '@/data/supermarkets';
import { eligibleRecipes } from '@/domain/filters';
import { averageNutritionPerServing } from '@/domain/nutrition';
import { ALLERGEN_OPTIONS, APPLIANCE_OPTIONS, DIET_OPTIONS } from '@/domain/preferences';
import { formatMoney } from '@/domain/pricing';
import { useHerbiStore } from '@/store/useHerbiStore';
import { colors, radius, spacing, typography } from '@/theme/theme';

export default function ProfileScreen() {
  const router = useRouter();
  const preferences = useHerbiStore((state) => state.preferences);
  const plan = useHerbiStore((state) => state.plan);
  const favourites = useHerbiStore((state) => state.favouriteRecipeIds);
  const setPreferences = useHerbiStore((state) => state.setPreferences);
  const toggleDislike = useHerbiStore((state) => state.toggleDislike);
  const toggleAllergen = useHerbiStore((state) => state.toggleAllergen);
  const toggleAppliance = useHerbiStore((state) => state.toggleAppliance);
  const resetDismissed = useHerbiStore((state) => state.resetDismissed);
  const resetAll = useHerbiStore((state) => state.resetAll);

  const matching = eligibleRecipes(CATALOG, preferences).length;
  const nutrition = averageNutritionPerServing(plan, CATALOG);

  return (
    <Screen scroll testID="profile-screen">
      <Text style={styles.title}>Tu perfil</Text>
      <Text testID="matching-count" style={styles.subtitle}>
        {matching} de {CATALOG.recipes.length} recetas encajan con cómo comes
      </Text>

      <View style={styles.section}>
        <SectionHeader title="Media de tus cenas" subtitle="Por ración, en toda la semana" />
        <View style={styles.spaced}>
          <NutritionRow nutrition={nutrition} />
        </View>
      </View>

      <View style={styles.section}>
        <SectionHeader title="Tu casa" />
        <View style={styles.spaced}>
          <Stepper
            testID="profile-household"
            label="Personas"
            value={preferences.householdSize}
            min={1}
            max={12}
            onChange={(value) => setPreferences({ householdSize: value })}
          />
        </View>
        <View style={styles.spaced}>
          <Stepper
            testID="profile-dinners"
            label="Cenas por semana"
            value={preferences.dinnersPerWeek}
            min={1}
            max={7}
            onChange={(value) => setPreferences({ dinnersPerWeek: value })}
          />
        </View>
        <View style={styles.spaced}>
          <Stepper
            testID="profile-budget"
            label="Presupuesto semanal"
            value={preferences.weeklyBudget}
            min={10}
            max={200}
            step={5}
            formatValue={(value) => formatMoney(value)}
            onChange={(value) => setPreferences({ weeklyBudget: value })}
          />
        </View>
      </View>

      <View style={styles.section}>
        <SectionHeader title="Dieta" />
        <View style={styles.stack}>
          {DIET_OPTIONS.map((option) => (
            <SelectCard
              key={option.id}
              testID={`profile-diet-${option.id}`}
              label={option.label}
              blurb={option.blurb}
              emoji={option.emoji}
              selected={preferences.diet === option.id}
              onPress={() => setPreferences({ diet: option.id })}
            />
          ))}
        </View>
      </View>

      <View style={styles.section}>
        <SectionHeader title="Evitar" subtitle="Alérgenos que Herbi deja fuera del plan por completo" />
        <View style={styles.chips}>
          {ALLERGEN_OPTIONS.map((option) => (
            <Chip
              key={option.id}
              testID={`profile-allergen-${option.id}`}
              label={option.label}
              selected={preferences.avoidedAllergens.includes(option.id)}
              onPress={() => toggleAllergen(option.id)}
            />
          ))}
        </View>
      </View>

      <View style={styles.section}>
        <SectionHeader title="Lo que no comes" />
        <View style={styles.chips}>
          {COMMON_DISLIKES.map((id) => {
            const ingredient = INGREDIENTS[id];
            if (!ingredient) return null;
            return (
              <Chip
                key={id}
                testID={`profile-dislike-${id}`}
                label={ingredient.name}
                selected={preferences.dislikedIngredientIds.includes(id)}
                onPress={() => toggleDislike(id)}
              />
            );
          })}
        </View>
      </View>

      <View style={styles.section}>
        <SectionHeader title="Electrodomésticos" />
        <View style={styles.chips}>
          {APPLIANCE_OPTIONS.map((option) => (
            <Chip
              key={option.id}
              testID={`profile-appliance-${option.id}`}
              label={`${option.emoji} ${option.label}`}
              selected={preferences.appliances.includes(option.id)}
              onPress={() => toggleAppliance(option.id)}
            />
          ))}
        </View>
      </View>

      <View style={styles.section}>
        <SectionHeader title="Supermercado" subtitle="Fija tus precios y el orden de los pasillos" />
        <View style={styles.chips}>
          {SUPERMARKETS.map((supermarket) => (
            <Chip
              key={supermarket.id}
              testID={`profile-supermarket-${supermarket.id}`}
              label={supermarket.name}
              selected={preferences.supermarketId === supermarket.id}
              onPress={() => setPreferences({ supermarketId: supermarket.id })}
            />
          ))}
        </View>
      </View>

      <View style={styles.section}>
        <SectionHeader title="Recetas guardadas" trailing={`${favourites.length}`} />
        <View style={styles.spaced}>
          {favourites.length === 0 ? (
            <Text style={styles.muted}>Toca el corazón en Descubrir para guardar una receta.</Text>
          ) : (
            <View style={styles.chips}>
              {favourites.map((id) => {
                const recipe = CATALOG.recipes.find((r) => r.id === id);
                if (!recipe) return null;
                return (
                  <Chip
                    key={id}
                    testID={`favourite-${id}`}
                    label={recipe.title}
                    onPress={() => router.push(`/recipe/${id}`)}
                  />
                );
              })}
            </View>
          )}
        </View>
      </View>

      <View style={styles.section}>
        <AppButton label="Recuperar las saltadas" variant="secondary" onPress={resetDismissed} />
        <AppButton
          label="Empezar de cero"
          variant="danger"
          testID="reset-all"
          onPress={() => {
            resetAll();
            router.replace('/onboarding');
          }}
          style={styles.spaced}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { ...typography.display, color: colors.text },
  subtitle: { ...typography.caption, color: colors.textMuted, marginTop: spacing.xs },
  section: { marginTop: spacing.xxl, gap: spacing.sm },
  spaced: { marginTop: spacing.md },
  stack: { marginTop: spacing.md, gap: spacing.sm },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: spacing.md },
  muted: {
    ...typography.caption,
    color: colors.textMuted,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
  },
});
