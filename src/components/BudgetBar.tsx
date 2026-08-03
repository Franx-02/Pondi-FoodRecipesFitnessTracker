import { StyleSheet, Text, View } from 'react-native';

import { budgetMessage } from '@/domain/budget';
import { formatMoney } from '@/domain/pricing';
import type { BudgetSummary } from '@/domain/types';
import { colors, radius, spacing, typography } from '@/theme/theme';

interface BudgetBarProps {
  summary: BudgetSummary;
  compact?: boolean;
}

const TONE: Record<BudgetSummary['verdict'], { fill: string; track: string; text: string }> = {
  under: { fill: colors.success, track: colors.successSoft, text: colors.success },
  'on-track': { fill: colors.warning, track: colors.warningSoft, text: colors.warning },
  over: { fill: colors.danger, track: colors.dangerSoft, text: colors.danger },
};

/** The running shop total Herbi keeps in front of you while you plan. */
export function BudgetBar({ summary, compact = false }: BudgetBarProps) {
  const tone = TONE[summary.verdict];
  const width = `${Math.min(100, Math.max(0, summary.ratio * 100))}%` as const;

  return (
    <View testID="budget-bar" style={[styles.wrap, compact && styles.compact]}>
      <View style={styles.row}>
        <Text testID="budget-total" style={styles.total}>
          {formatMoney(summary.total)}
        </Text>
        <Text style={styles.budget}>de {formatMoney(summary.budget)}</Text>
      </View>
      <View style={[styles.track, { backgroundColor: tone.track }]}>
        <View testID="budget-fill" style={[styles.fill, { width, backgroundColor: tone.fill }]} />
      </View>
      <View style={styles.row}>
        <Text testID="budget-message" style={[styles.message, { color: tone.text }]}>
          {budgetMessage(summary)}
        </Text>
        {summary.servings > 0 ? (
          <Text style={styles.perServing}>{formatMoney(summary.costPerServing)} por ración</Text>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  compact: { padding: spacing.md },
  row: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' },
  total: { ...typography.title, color: colors.text },
  budget: { ...typography.caption, color: colors.textMuted },
  track: { height: 10, borderRadius: radius.pill, overflow: 'hidden' },
  fill: { height: 10, borderRadius: radius.pill },
  message: { ...typography.captionStrong },
  perServing: { ...typography.caption, color: colors.textMuted },
});
