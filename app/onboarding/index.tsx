import { useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { AppButton } from '@/components/AppButton';
import { Screen } from '@/components/Screen';
import { colors, radius, spacing, typography } from '@/theme/theme';

const HIGHLIGHTS = [
  {
    emoji: '🗓️',
    title: 'Una semana de cenas en minutos',
    body: 'Cuéntanos cómo comes y Herbi arma el plan.',
  },
  {
    emoji: '💶',
    title: 'Sabes lo que cuesta antes de comprar',
    body: 'El total se actualiza mientras montas la semana.',
  },
  {
    emoji: '🛒',
    title: 'Una lista ordenada por pasillos',
    body: 'Todo agrupado como está tu supermercado.',
  },
];

export default function Welcome() {
  const router = useRouter();

  return (
    <Screen scroll testID="welcome-screen">
      <View style={styles.hero}>
        <Text style={styles.logo}>herbi</Text>
        <Text style={styles.headline}>La cena, resuelta.</Text>
        <Text style={styles.sub}>
          Responde a unas preguntas y Herbi planifica tu semana, calcula la compra y escribe la lista.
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
        label="Empezar"
        testID="get-started"
        onPress={() => router.push('/onboarding/household')}
        style={styles.cta}
      />
      <Text style={styles.legal}>7 días gratis y luego eliges plan. Cancelas cuando quieras.</Text>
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
