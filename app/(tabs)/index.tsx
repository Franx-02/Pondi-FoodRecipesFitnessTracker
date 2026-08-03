import { useRouter } from 'expo-router';
import { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { AppButton } from '@/components/AppButton';
import { BudgetBar } from '@/components/BudgetBar';
import { DayCard } from '@/components/DayCard';
import { EmptyState } from '@/components/EmptyState';
import { Screen } from '@/components/Screen';
import { SectionHeader } from '@/components/SectionHeader';
import { CATALOG } from '@/data/catalog';
import { formatWeekStart, dayName } from '@/domain/dates';
import { eligibleRecipes } from '@/domain/filters';
import { estimateRecipeCost } from '@/domain/pricing';
import { useBudget, useHerbiStore, useSupermarket } from '@/store/useHerbiStore';
import { colors, radius, spacing, typography } from '@/theme/theme';

export default function PlanScreen() {
  const router = useRouter();
  const plan = useHerbiStore((state) => state.plan);
  const preferences = useHerbiStore((state) => state.preferences);
  const regeneratePlan = useHerbiStore((state) => state.regeneratePlan);
  const swapDay = useHerbiStore((state) => state.swapDay);
  const clearDay = useHerbiStore((state) => state.clearDay);
  const supermarket = useSupermarket();
  const budget = useBudget();

  const poolSize = useMemo(() => eligibleRecipes(CATALOG, preferences).length, [preferences]);

  const days = useMemo(() => {
    return Array.from({ length: preferences.dinnersPerWeek }, (_, dayIndex) => {
      const meal = plan.meals.find((m) => m.dayIndex === dayIndex);
      const recipe = meal ? CATALOG.recipes.find((r) => r.id === meal.recipeId) : undefined;
      return { dayIndex, meal, recipe };
    });
  }, [plan, preferences.dinnersPerWeek]);

  const filled = days.filter((day) => day.recipe).length;

  return (
    <Screen scroll testID="plan-screen">
      <View style={styles.header}>
        <View style={styles.headerText}>
          <Text style={styles.eyebrow}>SEMANA DEL {formatWeekStart(plan.weekStart).toUpperCase()}</Text>
          <Text style={styles.title}>Tus cenas</Text>
        </View>
        <Pressable
          testID="regenerate-plan"
          accessibilityRole="button"
          accessibilityLabel="Crear una semana nueva"
          onPress={regeneratePlan}
          style={({ pressed }) => [styles.refresh, pressed && styles.pressed]}
        >
          <Text style={styles.refreshText}>↻</Text>
        </Pressable>
      </View>

      <BudgetBar summary={budget} />

      {poolSize === 0 ? (
        <View style={styles.warning}>
          <Text style={styles.warningText}>
            Ninguna receta encaja con tus preferencias actuales. Relaja algún filtro en tu perfil
            para volver a ver sugerencias.
          </Text>
        </View>
      ) : null}

      <View style={styles.section}>
        <SectionHeader
          title="Esta semana"
          trailing={`${filled} de ${preferences.dinnersPerWeek} planificadas`}
        />
      </View>

      <View style={styles.days}>
        {days.map(({ dayIndex, meal, recipe }) =>
          meal && recipe ? (
            <DayCard
              key={dayIndex}
              dayIndex={dayIndex}
              recipe={recipe}
              servings={meal.servings}
              cost={estimateRecipeCost(recipe, meal.servings, supermarket, CATALOG.ingredients)}
              onPress={() => router.push(`/recipe/${recipe.id}`)}
              onSwap={() => swapDay(dayIndex)}
              onRemove={() => clearDay(dayIndex)}
            />
          ) : (
            <Pressable
              key={dayIndex}
              testID={`day-empty-${dayIndex}`}
              accessibilityRole="button"
              accessibilityLabel={`Añadir una cena para el ${dayName(dayIndex)}`}
              onPress={() => router.push('/discover')}
              style={({ pressed }) => [styles.emptyDay, pressed && styles.pressed]}
            >
              <Text style={styles.emptyDayName}>{dayName(dayIndex).toUpperCase()}</Text>
              <Text style={styles.emptyDayText}>+ Añadir una cena</Text>
            </Pressable>
          )
        )}
      </View>

      {filled === 0 && poolSize > 0 ? (
        <View style={styles.section}>
          <EmptyState
            testID="plan-empty"
            emoji="🥕"
            title="Todavía no hay cenas"
            message="Crea la semana de un toque, o elige tú desde Descubrir."
            actionLabel="Crear mi semana"
            onAction={regeneratePlan}
          />
        </View>
      ) : null}

      {filled > 0 ? (
        <AppButton
          label="Ver lista de la compra"
          testID="go-shopping"
          variant="secondary"
          onPress={() => router.push('/shopping')}
          style={styles.cta}
        />
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.lg,
  },
  headerText: { flex: 1, gap: 2 },
  eyebrow: { ...typography.micro, color: colors.accent },
  title: { ...typography.display, color: colors.text },
  refresh: {
    width: 46,
    height: 46,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  refreshText: { fontSize: 20, color: colors.primary },
  pressed: { opacity: 0.8 },
  section: { marginTop: spacing.xl },
  days: { marginTop: spacing.md, gap: spacing.md },
  emptyDay: {
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.border,
    padding: spacing.lg,
    gap: 4,
    backgroundColor: colors.surfaceAlt,
  },
  emptyDayName: { ...typography.micro, color: colors.textMuted },
  emptyDayText: { ...typography.bodyStrong, color: colors.primary },
  warning: {
    marginTop: spacing.md,
    backgroundColor: colors.warningSoft,
    borderRadius: radius.md,
    padding: spacing.md,
  },
  warningText: { ...typography.caption, color: colors.warning, lineHeight: 19 },
  cta: { marginTop: spacing.xl },
});
