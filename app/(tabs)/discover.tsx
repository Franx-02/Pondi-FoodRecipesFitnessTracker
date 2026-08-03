import { useRouter } from 'expo-router';
import { useMemo, useRef, useState } from 'react';
import {
  Animated,
  Dimensions,
  PanResponder,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { Chip } from '@/components/Chip';
import { EmptyState } from '@/components/EmptyState';
import { RecipeTile } from '@/components/RecipeTile';
import { Screen } from '@/components/Screen';
import { CATALOG } from '@/data/catalog';
import { eligibleRecipes } from '@/domain/filters';
import { rankByAffinity } from '@/domain/planner';
import { estimateCostPerServing, formatMoney } from '@/domain/pricing';
import { formatDuration } from '@/domain/units';
import type { Recipe } from '@/domain/types';
import { useHerbiStore, useSupermarket } from '@/store/useHerbiStore';
import { colors, radius, shadow, spacing, typography } from '@/theme/theme';

const SWIPE_THRESHOLD = Dimensions.get('window').width * 0.28;

export default function DiscoverScreen() {
  const router = useRouter();
  const preferences = useHerbiStore((state) => state.preferences);
  const plan = useHerbiStore((state) => state.plan);
  const dismissed = useHerbiStore((state) => state.dismissedRecipeIds);
  const cooked = useHerbiStore((state) => state.cookedRecipeIds);
  const favourites = useHerbiStore((state) => state.favouriteRecipeIds);
  const dismissRecipe = useHerbiStore((state) => state.dismissRecipe);
  const resetDismissed = useHerbiStore((state) => state.resetDismissed);
  const toggleFavourite = useHerbiStore((state) => state.toggleFavourite);
  const addToFirstFreeDay = useHerbiStore((state) => state.addToFirstFreeDay);
  const supermarket = useSupermarket();

  const [notice, setNotice] = useState<string | null>(null);
  const position = useRef(new Animated.ValueXY({ x: 0, y: 0 })).current;

  const deck = useMemo(() => {
    const planned = new Set(plan.meals.map((meal) => meal.recipeId));
    const pool = eligibleRecipes(CATALOG, preferences).filter(
      (recipe) => !dismissed.includes(recipe.id) && !planned.has(recipe.id)
    );
    const history = cooked
      .map((id) => CATALOG.recipes.find((r) => r.id === id))
      .filter((recipe): recipe is Recipe => Boolean(recipe));
    return rankByAffinity(pool, history);
  }, [preferences, plan, dismissed, cooked]);

  const current = deck[0];
  const next = deck[1];

  const reset = () => position.setValue({ x: 0, y: 0 });

  const handleSkip = (recipe: Recipe) => {
    dismissRecipe(recipe.id);
    setNotice(null);
    reset();
  };

  const handleAdd = (recipe: Recipe) => {
    const day = addToFirstFreeDay(recipe.id);
    setNotice(
      day === undefined
        ? 'Tu semana está completa: quita una cena en la pestaña Plan para añadir otra.'
        : `${recipe.title} se ha añadido a tu semana.`
    );
    reset();
  };

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_event, gesture) => Math.abs(gesture.dx) > 8,
        onPanResponderMove: (_event, gesture) => {
          position.setValue({ x: gesture.dx, y: gesture.dy * 0.2 });
        },
        onPanResponderRelease: (_event, gesture) => {
          const card = deck[0];
          if (!card) return reset();
          if (gesture.dx > SWIPE_THRESHOLD) return handleAdd(card);
          if (gesture.dx < -SWIPE_THRESHOLD) return handleSkip(card);
          Animated.spring(position, { toValue: { x: 0, y: 0 }, useNativeDriver: false }).start();
        },
      }),
    // Recreated when the deck changes so the responder always acts on the top card.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [deck]
  );

  const rotate = position.x.interpolate({
    inputRange: [-300, 0, 300],
    outputRange: ['-9deg', '0deg', '9deg'],
    extrapolate: 'clamp',
  });

  return (
    <Screen scroll testID="discover-screen">
      <Text style={styles.title}>Descubrir</Text>
      <Text style={styles.subtitle}>
        Desliza entre cenas que encajan en tu semana. Toca una tarjeta para ver la receta.
      </Text>

      {notice ? (
        <Text testID="discover-notice" style={styles.notice}>
          {notice}
        </Text>
      ) : null}

      {current ? (
        <>
          <View style={styles.deck}>
            {next ? (
              <View style={[styles.card, styles.behind]}>
                <RecipeTile recipe={next} fill />
              </View>
            ) : null}

            <Animated.View
              testID="discover-card"
              {...panResponder.panHandlers}
              style={[
                styles.card,
                { transform: [{ translateX: position.x }, { translateY: position.y }, { rotate }] },
              ]}
            >
              <Pressable
                testID="discover-open"
                accessibilityRole="button"
                accessibilityLabel={`Abrir ${current.title}`}
                onPress={() => router.push(`/recipe/${current.id}`)}
                style={styles.cardPress}
              >
                <View style={styles.image}>
                  <RecipeTile recipe={current} fill />
                </View>
                <View style={styles.cardBody}>
                  <Text testID="discover-title" style={styles.cardTitle}>
                    {current.title}
                  </Text>
                  <Text style={styles.cardSummary} numberOfLines={2}>
                    {current.summary}
                  </Text>
                  <View style={styles.chips}>
                    <Chip label={formatDuration(current.prepMinutes + current.cookMinutes)} />
                    <Chip
                      label={`${formatMoney(
                        estimateCostPerServing(
                          current,
                          preferences.householdSize,
                          supermarket,
                          CATALOG.ingredients
                        )
                      )} por ración`}
                      tone="accent"
                    />
                    <Chip label={`${current.nutritionPerServing.calories} kcal`} />
                    <Chip label={`${current.nutritionPerServing.protein} g de proteína`} />
                  </View>
                </View>
              </Pressable>
            </Animated.View>
          </View>

          <View style={styles.actions}>
            <Pressable
              testID="discover-skip"
              accessibilityRole="button"
              accessibilityLabel={`Saltar ${current.title}`}
              onPress={() => handleSkip(current)}
              style={({ pressed }) => [styles.circle, styles.skip, pressed && styles.pressed]}
            >
              <Text style={styles.skipText}>✕</Text>
            </Pressable>
            <Pressable
              testID="discover-favourite"
              accessibilityRole="button"
              accessibilityLabel={`Guardar ${current.title}`}
              onPress={() => toggleFavourite(current.id)}
              style={({ pressed }) => [styles.circle, styles.fav, pressed && styles.pressed]}
            >
              <Text style={styles.favText}>{favourites.includes(current.id) ? '♥' : '♡'}</Text>
            </Pressable>
            <Pressable
              testID="discover-add"
              accessibilityRole="button"
              accessibilityLabel={`Añadir ${current.title} a mi semana`}
              onPress={() => handleAdd(current)}
              style={({ pressed }) => [styles.circle, styles.add, pressed && styles.pressed]}
            >
              <Text style={styles.addText}>+</Text>
            </Pressable>
          </View>
          <Text style={styles.hint}>Te quedan {deck.length} cenas por ver</Text>
        </>
      ) : (
        <View style={styles.emptyWrap}>
          <EmptyState
            testID="discover-empty"
            emoji="🍽️"
            title="Por ahora no queda nada más"
            message="Ya has visto todas las cenas que encajan contigo. Recupera las que saltaste para volver a verlas."
            actionLabel="Recuperar las saltadas"
            onAction={resetDismissed}
          />
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { ...typography.display, color: colors.text },
  subtitle: { ...typography.caption, color: colors.textMuted, marginTop: spacing.xs, lineHeight: 19 },
  notice: {
    ...typography.captionStrong,
    color: colors.primaryDark,
    backgroundColor: colors.accentSoft,
    borderRadius: radius.md,
    padding: spacing.md,
    marginTop: spacing.md,
  },
  deck: { marginTop: spacing.lg, height: 430 },
  card: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
    ...shadow.card,
  },
  behind: { transform: [{ scale: 0.95 }, { translateY: 12 }], opacity: 0.55 },
  cardPress: { flex: 1 },
  image: { height: 230 },
  cardBody: { padding: spacing.lg, gap: spacing.sm, flex: 1 },
  cardTitle: { ...typography.title, color: colors.text },
  cardSummary: { ...typography.caption, color: colors.textMuted, lineHeight: 19 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: spacing.xs },
  actions: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: spacing.xl,
    marginTop: spacing.xl,
  },
  circle: {
    width: 62,
    height: 62,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
  },
  skip: { backgroundColor: colors.surface, borderColor: colors.border },
  skipText: { fontSize: 22, color: colors.textMuted },
  fav: { backgroundColor: colors.surface, borderColor: colors.danger, width: 52, height: 52 },
  favText: { fontSize: 20, color: colors.danger },
  add: { backgroundColor: colors.primary, borderColor: colors.primary },
  addText: { fontSize: 28, color: colors.surface, lineHeight: 32 },
  pressed: { opacity: 0.8 },
  hint: { ...typography.caption, color: colors.textMuted, textAlign: 'center', marginTop: spacing.lg },
  emptyWrap: { marginTop: spacing.xl },
});
