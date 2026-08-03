import { Pressable, StyleSheet, Text, View } from 'react-native';

import { RecipeTile } from '@/components/RecipeTile';
import { dayName } from '@/domain/dates';
import { formatMoney } from '@/domain/pricing';
import { formatDuration } from '@/domain/units';
import type { Recipe } from '@/domain/types';
import { colors, radius, shadow, spacing, typography } from '@/theme/theme';

interface DayCardProps {
  dayIndex: number;
  recipe: Recipe;
  servings: number;
  cost: number;
  onPress: () => void;
  onSwap: () => void;
  onRemove: () => void;
}

export function DayCard({
  dayIndex,
  recipe,
  servings,
  cost,
  onPress,
  onSwap,
  onRemove,
}: DayCardProps) {
  return (
    <View testID={`day-card-${dayIndex}`} style={styles.card}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${dayName(dayIndex)}: ${recipe.title}`}
        testID={`day-open-${dayIndex}`}
        onPress={onPress}
        style={({ pressed }) => [styles.main, pressed && styles.pressed]}
      >
        <RecipeTile recipe={recipe} size={68} />
        <View style={styles.body}>
          <Text style={styles.day}>{dayName(dayIndex).toUpperCase()}</Text>
          <Text testID={`day-title-${dayIndex}`} style={styles.title} numberOfLines={2}>
            {recipe.title}
          </Text>
          <Text style={styles.meta}>
            {formatDuration(recipe.prepMinutes + recipe.cookMinutes)} · {servings}{' '}
            {servings === 1 ? 'ración' : 'raciones'} · {formatMoney(cost)}
          </Text>
        </View>
      </Pressable>
      <View style={styles.actions}>
        <Pressable
          testID={`day-swap-${dayIndex}`}
          accessibilityRole="button"
          accessibilityLabel={`Cambiar la cena del ${dayName(dayIndex)}`}
          onPress={onSwap}
          style={({ pressed }) => [styles.action, pressed && styles.pressed]}
        >
          <Text style={styles.actionText}>↻ Cambiar</Text>
        </Pressable>
        <Pressable
          testID={`day-remove-${dayIndex}`}
          accessibilityRole="button"
          accessibilityLabel={`Quitar la cena del ${dayName(dayIndex)}`}
          onPress={onRemove}
          style={({ pressed }) => [styles.action, pressed && styles.pressed]}
        >
          <Text style={[styles.actionText, styles.remove]}>Quitar</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
    ...shadow.card,
  },
  main: { flexDirection: 'row', gap: spacing.md, padding: spacing.md, alignItems: 'center' },
  pressed: { opacity: 0.82 },
  body: { flex: 1, gap: 3 },
  day: { ...typography.micro, color: colors.accent },
  title: { ...typography.bodyStrong, color: colors.text, fontSize: 16 },
  meta: { ...typography.caption, color: colors.textMuted },
  actions: { flexDirection: 'row', borderTopWidth: 1, borderTopColor: colors.border },
  action: { flex: 1, paddingVertical: spacing.md, alignItems: 'center' },
  actionText: { ...typography.captionStrong, color: colors.primary },
  remove: { color: colors.textMuted },
});
