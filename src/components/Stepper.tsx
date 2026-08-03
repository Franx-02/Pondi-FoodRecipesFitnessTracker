import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, radius, spacing, typography } from '@/theme/theme';

interface StepperProps {
  value: number;
  onChange: (next: number) => void;
  min?: number;
  max?: number;
  step?: number;
  label?: string;
  formatValue?: (value: number) => string;
  testID?: string;
}

export function Stepper({
  value,
  onChange,
  min = 1,
  max = 12,
  step = 1,
  label,
  formatValue,
  testID,
}: StepperProps) {
  const decrement = () => onChange(Math.max(min, value - step));
  const increment = () => onChange(Math.min(max, value + step));

  return (
    <View testID={testID} style={styles.wrap}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <View style={styles.controls}>
        <Pressable
          testID={testID ? `${testID}-minus` : undefined}
          accessibilityRole="button"
          accessibilityLabel={`Decrease ${label ?? 'value'}`}
          disabled={value <= min}
          onPress={decrement}
          style={({ pressed }) => [styles.button, value <= min && styles.disabled, pressed && styles.pressed]}
        >
          <Text style={styles.symbol}>−</Text>
        </Pressable>
        <Text testID={testID ? `${testID}-value` : undefined} style={styles.value}>
          {formatValue ? formatValue(value) : value}
        </Text>
        <Pressable
          testID={testID ? `${testID}-plus` : undefined}
          accessibilityRole="button"
          accessibilityLabel={`Increase ${label ?? 'value'}`}
          disabled={value >= max}
          onPress={increment}
          style={({ pressed }) => [styles.button, value >= max && styles.disabled, pressed && styles.pressed]}
        >
          <Text style={styles.symbol}>+</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.sm },
  label: { ...typography.captionStrong, color: colors.textMuted },
  controls: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  button: {
    width: 46,
    height: 46,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
  },
  disabled: { opacity: 0.35 },
  pressed: { opacity: 0.75 },
  symbol: { fontSize: 22, color: colors.primary, fontWeight: '700', lineHeight: 26 },
  value: { ...typography.title, color: colors.text, minWidth: 72, textAlign: 'center' },
});
