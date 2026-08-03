import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { AppButton } from '@/components/AppButton';
import { Chip } from '@/components/Chip';
import { EmptyState } from '@/components/EmptyState';
import { NutritionRow } from '@/components/NutritionRow';
import { RecipeTile } from '@/components/RecipeTile';
import { Screen } from '@/components/Screen';
import { SectionHeader } from '@/components/SectionHeader';
import { Stepper } from '@/components/Stepper';
import { CATALOG } from '@/data/catalog';
import { findRecipe } from '@/data/recipes';
import { dayName } from '@/domain/dates';
import { macroSplit } from '@/domain/nutrition';
import { estimateRecipeCost, formatMoney, scaleQuantity } from '@/domain/pricing';
import { allergenLabel, applianceLabel, cuisineLabel } from '@/domain/preferences';
import { formatDuration, formatQuantity } from '@/domain/units';
import { useHerbiStore, useSupermarket } from '@/store/useHerbiStore';
import { colors, radius, spacing, typography } from '@/theme/theme';

export default function RecipeDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const preferences = useHerbiStore((state) => state.preferences);
  const plan = useHerbiStore((state) => state.plan);
  const favourites = useHerbiStore((state) => state.favouriteRecipeIds);
  const toggleFavourite = useHerbiStore((state) => state.toggleFavourite);
  const addToFirstFreeDay = useHerbiStore((state) => state.addToFirstFreeDay);
  const supermarket = useSupermarket();

  const recipe = typeof id === 'string' ? findRecipe(id) : undefined;
  const plannedMeal = recipe ? plan.meals.find((meal) => meal.recipeId === recipe.id) : undefined;
  const [servings, setServings] = useState(plannedMeal?.servings ?? preferences.householdSize);
  const [notice, setNotice] = useState<string | null>(null);

  if (!recipe) {
    return (
      <Screen scroll testID="recipe-screen">
        <EmptyState
          testID="recipe-missing"
          emoji="🤔"
          title="Receta no encontrada"
          message="Esa receta ya no está disponible."
          actionLabel="Volver a mi plan"
          onAction={() => router.replace('/(tabs)')}
        />
      </Screen>
    );
  }

  const cost = estimateRecipeCost(recipe, servings, supermarket, CATALOG.ingredients);
  const macros = macroSplit(recipe.nutritionPerServing);
  const isFavourite = favourites.includes(recipe.id);

  const addToWeek = () => {
    const day = addToFirstFreeDay(recipe.id);
    setNotice(
      day === undefined
        ? plannedMeal
          ? 'Ya está en tu plan de esta semana.'
          : 'Tu semana está completa: quita antes una cena.'
        : `Añadida al ${dayName(day)}.`
    );
  };

  return (
    <Screen scroll testID="recipe-screen">
      <View style={styles.hero}>
        <RecipeTile recipe={recipe} fill />
        <Pressable
          testID="recipe-close"
          accessibilityRole="button"
          accessibilityLabel="Cerrar receta"
          onPress={() => router.back()}
          style={styles.close}
        >
          <Text style={styles.closeText}>✕</Text>
        </Pressable>
      </View>

      <View style={styles.titleRow}>
        <Text testID="recipe-title" style={styles.title}>
          {recipe.title}
        </Text>
        <Pressable
          testID="recipe-favourite"
          accessibilityRole="button"
          accessibilityState={{ selected: isFavourite }}
          accessibilityLabel={isFavourite ? 'Quitar de guardadas' : 'Guardar receta'}
          onPress={() => toggleFavourite(recipe.id)}
          style={styles.heart}
        >
          <Text style={styles.heartText}>{isFavourite ? '♥' : '♡'}</Text>
        </Pressable>
      </View>
      <Text style={styles.summary}>{recipe.summary}</Text>

      <View style={styles.chips}>
        <Chip label={`Prep. ${formatDuration(recipe.prepMinutes)}`} />
        <Chip label={`Cocción ${formatDuration(recipe.cookMinutes)}`} />
        <Chip label={cuisineLabel(recipe.cuisine)} tone="accent" />
        {recipe.appliances.map((appliance) => (
          <Chip key={appliance} label={applianceLabel(appliance)} />
        ))}
        {recipe.allergens.map((allergen) => (
          <Chip key={allergen} label={`Contiene ${allergenLabel(allergen).toLowerCase()}`} tone="warning" />
        ))}
      </View>

      <View style={styles.costCard}>
        <View>
          <Text style={styles.costLabel}>Coste estimado en {supermarket.name}</Text>
          <Text testID="recipe-cost" style={styles.costValue}>
            {formatMoney(cost)}
          </Text>
          <Text style={styles.costPer}>{formatMoney(cost / servings)} por ración</Text>
        </View>
        <Stepper
          testID="recipe-servings"
          label="Raciones"
          value={servings}
          min={1}
          max={12}
          onChange={setServings}
        />
      </View>

      {notice ? (
        <Text testID="recipe-notice" style={styles.notice}>
          {notice}
        </Text>
      ) : null}

      <AppButton
        label={plannedMeal ? 'Ya está en tu plan' : 'Añadir a mi semana'}
        testID="recipe-add"
        onPress={addToWeek}
        disabled={Boolean(plannedMeal)}
        style={styles.addButton}
      />

      <View style={styles.section}>
        <SectionHeader title="Ingredientes" trailing={`para ${servings}`} />
        <View style={styles.list}>
          {recipe.ingredients.map((line) => {
            const ingredient = CATALOG.ingredients[line.ingredientId];
            if (!ingredient) return null;
            const quantity = scaleQuantity(line.quantity, recipe.baseServings, servings);
            return (
              <View
                key={line.ingredientId}
                testID={`ingredient-${line.ingredientId}`}
                style={styles.ingredient}
              >
                <Text style={styles.ingredientName}>{ingredient.name}</Text>
                <Text style={styles.ingredientQty}>
                  {formatQuantity(quantity, ingredient.unit)}
                </Text>
              </View>
            );
          })}
        </View>
      </View>

      <View style={styles.section}>
        <SectionHeader title="Elaboración" trailing={`${recipe.steps.length} pasos`} />
        <View style={styles.list}>
          {recipe.steps.map((step, index) => (
            <View key={step} testID={`step-${index}`} style={styles.step}>
              <View style={styles.stepNumber}>
                <Text style={styles.stepNumberText}>{index + 1}</Text>
              </View>
              <Text style={styles.stepText}>{step}</Text>
            </View>
          ))}
        </View>
      </View>

      <View style={styles.section}>
        <SectionHeader title="Nutrición" subtitle="Por ración" />
        <View style={styles.list}>
          <NutritionRow
            nutrition={recipe.nutritionPerServing}
            caption={`${macros.protein} % proteína · ${macros.carbs} % carbos · ${macros.fat} % grasa`}
          />
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { height: 220, borderRadius: radius.xl, overflow: 'hidden' },
  close: {
    position: 'absolute',
    top: spacing.md,
    right: spacing.md,
    width: 36,
    height: 36,
    borderRadius: radius.pill,
    backgroundColor: colors.overlay,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeText: { color: colors.surface, fontSize: 16 },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
    marginTop: spacing.lg,
  },
  title: { ...typography.display, color: colors.text, flex: 1 },
  heart: { padding: spacing.xs },
  heartText: { fontSize: 26, color: colors.danger },
  summary: { ...typography.body, color: colors.textMuted, marginTop: spacing.sm, lineHeight: 21 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: spacing.lg },
  costCard: {
    marginTop: spacing.xl,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  costLabel: { ...typography.micro, color: colors.textMuted },
  costValue: { ...typography.title, color: colors.text, marginTop: 2 },
  costPer: { ...typography.caption, color: colors.textMuted },
  notice: {
    ...typography.captionStrong,
    color: colors.primaryDark,
    backgroundColor: colors.accentSoft,
    borderRadius: radius.md,
    padding: spacing.md,
    marginTop: spacing.lg,
  },
  addButton: { marginTop: spacing.lg },
  section: { marginTop: spacing.xxl },
  list: { marginTop: spacing.md, gap: spacing.sm },
  ingredient: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
  },
  ingredientName: { ...typography.body, color: colors.text, flex: 1 },
  ingredientQty: { ...typography.bodyStrong, color: colors.primary },
  step: { flexDirection: 'row', gap: spacing.md, alignItems: 'flex-start' },
  stepNumber: {
    width: 26,
    height: 26,
    borderRadius: radius.pill,
    backgroundColor: colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  stepNumberText: { ...typography.captionStrong, color: colors.primaryDark },
  stepText: { ...typography.body, color: colors.text, flex: 1, lineHeight: 22 },
});
