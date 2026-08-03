import { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { AppButton } from '@/components/AppButton';
import { Screen } from '@/components/Screen';
import { colors, radius, spacing, typography } from '@/theme/theme';

interface OnboardingStepProps {
  step: number;
  totalSteps: number;
  title: string;
  subtitle?: string;
  children: ReactNode;
  primaryLabel?: string;
  onPrimary: () => void;
  primaryDisabled?: boolean;
  testID?: string;
}

/** Shared chrome for every onboarding question: progress, title, footer CTA. */
export function OnboardingStep({
  step,
  totalSteps,
  title,
  subtitle,
  children,
  primaryLabel = 'Continuar',
  onPrimary,
  primaryDisabled = false,
  testID,
}: OnboardingStepProps) {
  return (
    <View style={styles.root} testID={testID}>
      <Screen scroll footerSpace={96}>
        <View style={styles.progressTrack}>
          <View
            testID="onboarding-progress"
            accessibilityLabel={`Paso ${step} de ${totalSteps}`}
            style={[styles.progressFill, { width: `${(step / totalSteps) * 100}%` }]}
          />
        </View>
        <Text style={styles.stepLabel}>
          Paso {step} de {totalSteps}
        </Text>
        <Text style={styles.title}>{title}</Text>
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
        <View style={styles.content}>{children}</View>
      </Screen>
      <View style={styles.footer}>
        <AppButton
          label={primaryLabel}
          onPress={onPrimary}
          disabled={primaryDisabled}
          testID="onboarding-continue"
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  progressTrack: {
    height: 6,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceAlt,
    overflow: 'hidden',
  },
  progressFill: { height: 6, borderRadius: radius.pill, backgroundColor: colors.accent },
  stepLabel: { ...typography.micro, color: colors.textMuted, marginTop: spacing.md },
  title: { ...typography.display, color: colors.text, marginTop: spacing.sm },
  subtitle: { ...typography.body, color: colors.textMuted, marginTop: spacing.sm, lineHeight: 21 },
  content: { marginTop: spacing.xl, gap: spacing.md },
  footer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.xl,
    backgroundColor: colors.background,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
});
