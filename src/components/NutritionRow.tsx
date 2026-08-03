import { StyleSheet, Text, View } from 'react-native';

import type { NutritionPerServing } from '@/domain/types';
import { colors, radius, spacing, typography } from '@/theme/theme';

interface NutritionRowProps {
  nutrition: NutritionPerServing;
  caption?: string;
}

/** Herbi shows calories plus the macro breakdown on every recipe. */
export function NutritionRow({ nutrition, caption }: NutritionRowProps) {
  const cells = [
    { label: 'Calorías', value: `${nutrition.calories}`, testID: 'nutrition-calories' },
    { label: 'Proteína', value: `${nutrition.protein} g`, testID: 'nutrition-protein' },
    { label: 'Carbos', value: `${nutrition.carbs} g`, testID: 'nutrition-carbs' },
    { label: 'Grasa', value: `${nutrition.fat} g`, testID: 'nutrition-fat' },
    { label: 'Fibra', value: `${nutrition.fibre} g`, testID: 'nutrition-fibre' },
  ];

  return (
    <View testID="nutrition-row" style={styles.wrap}>
      <View style={styles.grid}>
        {cells.map((cell) => (
          <View key={cell.label} style={styles.cell}>
            <Text testID={cell.testID} style={styles.value}>
              {cell.value}
            </Text>
            <Text style={styles.label}>{cell.label}</Text>
          </View>
        ))}
      </View>
      {caption ? <Text style={styles.caption}>{caption}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  grid: { flexDirection: 'row', justifyContent: 'space-between' },
  cell: { alignItems: 'center', gap: 2, flex: 1 },
  value: { ...typography.bodyStrong, color: colors.text },
  label: { ...typography.micro, color: colors.textMuted, textTransform: 'uppercase' },
  caption: { ...typography.caption, color: colors.textMuted, textAlign: 'center' },
});
