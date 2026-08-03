import { Pressable, StyleSheet, Text } from 'react-native';

import { colors, radius, spacing, typography } from '@/theme/theme';

interface ChipProps {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  tone?: 'neutral' | 'accent' | 'warning' | 'danger';
  testID?: string;
}

export function Chip({ label, selected = false, onPress, tone = 'neutral', testID }: ChipProps) {
  const content = (
    <Text style={[styles.label, selected && styles.labelSelected, !onPress && toneText[tone]]}>
      {label}
    </Text>
  );

  if (!onPress) {
    return (
      <Text testID={testID} style={[styles.chip, styles.static, toneBg[tone], toneText[tone]]}>
        {label}
      </Text>
    );
  }

  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={({ pressed }) => [styles.chip, selected && styles.chipSelected, pressed && styles.pressed]}
    >
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    overflow: 'hidden',
  },
  static: { borderWidth: 0, ...typography.captionStrong },
  chipSelected: { backgroundColor: colors.primary, borderColor: colors.primary },
  pressed: { opacity: 0.8 },
  label: { ...typography.captionStrong, color: colors.text },
  labelSelected: { color: colors.surface },
});

const toneBg = StyleSheet.create({
  neutral: { backgroundColor: colors.surfaceAlt },
  accent: { backgroundColor: colors.accentSoft },
  warning: { backgroundColor: colors.warningSoft },
  danger: { backgroundColor: colors.dangerSoft },
});

const toneText = StyleSheet.create({
  neutral: { color: colors.textMuted },
  accent: { color: colors.primaryDark },
  warning: { color: colors.warning },
  danger: { color: colors.danger },
});
