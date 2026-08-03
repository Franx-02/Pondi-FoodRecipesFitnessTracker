import { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { BudgetBar } from '@/components/BudgetBar';
import { EmptyState } from '@/components/EmptyState';
import { Screen } from '@/components/Screen';
import { CATALOG } from '@/data/catalog';
import { AISLE_EMOJI } from '@/data/supermarkets';
import { formatMoney } from '@/domain/pricing';
import { recipeTitlesFor } from '@/domain/shopping';
import { formatPacks } from '@/domain/units';
import { useBudget, useHerbiStore, useShoppingList, useSupermarket } from '@/store/useHerbiStore';
import { colors, radius, spacing, typography } from '@/theme/theme';

export default function ShoppingScreen() {
  const list = useShoppingList();
  const budget = useBudget();
  const supermarket = useSupermarket();
  const checked = useHerbiStore((state) => state.checkedIngredientIds);
  const toggleChecked = useHerbiStore((state) => state.toggleChecked);
  const clearChecked = useHerbiStore((state) => state.clearChecked);
  const regeneratePlan = useHerbiStore((state) => state.regeneratePlan);

  const remaining = useMemo(
    () => list.itemCount - list.aisles.flatMap((a) => a.lines).filter((l) => checked.includes(l.ingredientId)).length,
    [list, checked]
  );

  if (list.itemCount === 0) {
    return (
      <Screen scroll testID="shopping-screen">
        <Text style={styles.title}>Lista de la compra</Text>
        <View style={styles.emptyWrap}>
          <EmptyState
            testID="shopping-empty"
            emoji="🛒"
            title="Todavía no hay nada que comprar"
            message="Planifica unas cenas y Herbi las convierte en una lista ordenada por pasillos."
            actionLabel="Crear mi semana"
            onAction={regeneratePlan}
          />
        </View>
      </Screen>
    );
  }

  return (
    <Screen scroll testID="shopping-screen">
      <Text style={styles.title}>Lista de la compra</Text>
      <Text style={styles.subtitle}>
        {list.itemCount} productos en {supermarket.name}, por pasillos · faltan {remaining}
      </Text>

      <View style={styles.budget}>
        <BudgetBar summary={budget} compact />
      </View>

      {list.aisles.map((aisle) => (
        <View key={aisle.aisle} testID={`aisle-${aisle.aisle}`} style={styles.aisle}>
          <View style={styles.aisleHeader}>
            <Text style={styles.aisleTitle}>
              {AISLE_EMOJI[aisle.aisle]} {aisle.label}
            </Text>
            <Text style={styles.aisleSubtotal}>{formatMoney(aisle.subtotal)}</Text>
          </View>

          {aisle.lines.map((line) => {
            const isChecked = checked.includes(line.ingredientId);
            const usedIn = recipeTitlesFor(line, CATALOG);
            return (
              <Pressable
                key={line.ingredientId}
                testID={`shopping-item-${line.ingredientId}`}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: isChecked }}
                accessibilityLabel={line.name}
                onPress={() => toggleChecked(line.ingredientId)}
                style={({ pressed }) => [styles.line, pressed && styles.pressed]}
              >
                <View style={[styles.box, isChecked && styles.boxOn]}>
                  {isChecked ? <Text style={styles.tick}>✓</Text> : null}
                </View>
                <View style={styles.lineBody}>
                  <Text style={[styles.lineName, isChecked && styles.struck]}>{line.name}</Text>
                  <Text style={styles.lineMeta}>
                    {formatPacks(line.packs, line.packSize, line.unit)}
                    {usedIn.length > 0 ? ` · ${usedIn.join(', ')}` : ''}
                  </Text>
                </View>
                <Text style={[styles.lineCost, isChecked && styles.struck]}>
                  {formatMoney(line.lineCost)}
                </Text>
              </Pressable>
            );
          })}
        </View>
      ))}

      <View style={styles.totalRow}>
        <Text style={styles.totalLabel}>Total estimado</Text>
        <Text testID="shopping-total" style={styles.totalValue}>
          {formatMoney(list.total)}
        </Text>
      </View>

      <Pressable
        testID="clear-checked"
        accessibilityRole="button"
        onPress={clearChecked}
        style={({ pressed }) => [styles.clear, pressed && styles.pressed]}
      >
        <Text style={styles.clearText}>Desmarcar todo</Text>
      </Pressable>

      <Text style={styles.disclaimer}>
        Los precios son estimaciones a partir de los precios de {supermarket.name} y de envases
        enteros: si dos recetas comparten una lata, solo se compra una.
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { ...typography.display, color: colors.text },
  subtitle: { ...typography.caption, color: colors.textMuted, marginTop: spacing.xs },
  budget: { marginTop: spacing.lg },
  emptyWrap: { marginTop: spacing.xl },
  aisle: { marginTop: spacing.xl, gap: spacing.xs },
  aisleHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  aisleTitle: { ...typography.heading, color: colors.text },
  aisleSubtotal: { ...typography.captionStrong, color: colors.textMuted },
  line: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
  },
  pressed: { opacity: 0.8 },
  box: {
    width: 24,
    height: 24,
    borderRadius: radius.sm,
    borderWidth: 1.5,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  boxOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  tick: { color: colors.surface, fontSize: 13, fontWeight: '700' },
  lineBody: { flex: 1, gap: 2 },
  lineName: { ...typography.bodyStrong, color: colors.text },
  lineMeta: { ...typography.caption, color: colors.textMuted },
  lineCost: { ...typography.bodyStrong, color: colors.text },
  struck: { textDecorationLine: 'line-through', color: colors.textMuted },
  totalRow: {
    marginTop: spacing.xl,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.accentSoft,
    borderRadius: radius.lg,
    padding: spacing.lg,
  },
  totalLabel: { ...typography.bodyStrong, color: colors.primaryDark },
  totalValue: { ...typography.title, color: colors.primaryDark },
  clear: { marginTop: spacing.lg, alignItems: 'center', paddingVertical: spacing.md },
  clearText: { ...typography.captionStrong, color: colors.primary },
  disclaimer: {
    ...typography.caption,
    color: colors.textMuted,
    marginTop: spacing.md,
    lineHeight: 18,
  },
});
