import { useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { AppButton } from '@/components/AppButton';
import { Screen } from '@/components/Screen';
import { colors, radius, spacing, typography } from '@/theme/theme';

const HIGHLIGHTS = [
  { emoji: '🗓️', title: 'A week of dinners in minutes', body: 'Tell us how you eat and Herbi builds the plan.' },
  { emoji: '💷', title: 'Know the cost before you shop', body: 'Your total updates as you build the week.' },
  { emoji: '🛒', title: 'A list sorted by aisle', body: 'Everything grouped the way your shop is laid out.' },
];

export default function Welcome() {
  const router = useRouter();

  return (
    <Screen scroll testID="welcome-screen">
      <View style={styles.hero}>
        <Text style={styles.logo}>herbi</Text>
        <Text style={styles.headline}>Dinner, sorted.</Text>
        <Text style={styles.sub}>
          Answer a few questions and Herbi plans your week, prices your shop and writes the list.
        </Text>
      </View>

      <View style={styles.list}>
        {HIGHLIGHTS.map((item) => (
          <View key={item.title} style={styles.row}>
            <Text style={styles.emoji}>{item.emoji}</Text>
            <View style={styles.rowText}>
              <Text style={styles.rowTitle}>{item.title}</Text>
              <Text style={styles.rowBody}>{item.body}</Text>
            </View>
          </View>
        ))}
      </View>

      <AppButton
        label="Get started"
        testID="get-started"
        onPress={() => router.push('/onboarding/household')}
        style={styles.cta}
      />
      <Text style={styles.legal}>7 days free, then choose a plan. Cancel any time.</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { marginTop: spacing.xxl, gap: spacing.sm },
  logo: { ...typography.display, fontSize: 40, color: colors.primary, letterSpacing: -1.2 },
  headline: { ...typography.title, color: colors.text, marginTop: spacing.lg },
  sub: { ...typography.body, color: colors.textMuted, lineHeight: 22 },
  list: { marginTop: spacing.xxl, gap: spacing.md },
  row: {
    flexDirection: 'row',
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    alignItems: 'center',
  },
  emoji: { fontSize: 26 },
  rowText: { flex: 1, gap: 2 },
  rowTitle: { ...typography.bodyStrong, color: colors.text },
  rowBody: { ...typography.caption, color: colors.textMuted },
  cta: { marginTop: spacing.xxl },
  legal: { ...typography.caption, color: colors.textMuted, textAlign: 'center', marginTop: spacing.md },
});
