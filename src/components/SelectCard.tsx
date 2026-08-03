import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, radius, spacing, typography } from '@/theme/theme';

interface SelectCardProps {
  label: string;
  blurb?: string;
  emoji?: string;
  selected: boolean;
  onPress: () => void;
  testID?: string;
}

/** Full-width option row used throughout onboarding and settings. */
export function SelectCard({ label, blurb, emoji, selected, onPress, testID }: SelectCardProps) {
  return (
    <Pressable
      testID={testID}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: selected }}
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [styles.card, selected && styles.selected, pressed && styles.pressed]}
    >
      {emoji ? <Text style={styles.emoji}>{emoji}</Text> : null}
      <View style={styles.text}>
        <Text style={[styles.label, selected && styles.labelSelected]}>{label}</Text>
        {blurb ? <Text style={styles.blurb}>{blurb}</Text> : null}
      </View>
      <View style={[styles.check, selected && styles.checkOn]}>
        {selected ? <Text style={styles.tick}>✓</Text> : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderColor: colors.border,
    padding: spacing.lg,
  },
  selected: { borderColor: colors.primary, backgroundColor: colors.accentSoft },
  pressed: { opacity: 0.85 },
  emoji: { fontSize: 24 },
  text: { flex: 1, gap: 2 },
  label: { ...typography.bodyStrong, color: colors.text },
  labelSelected: { color: colors.primaryDark },
  blurb: { ...typography.caption, color: colors.textMuted },
  check: {
    width: 24,
    height: 24,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  tick: { color: colors.surface, fontSize: 13, fontWeight: '700' },
});
