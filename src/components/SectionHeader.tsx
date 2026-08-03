import { StyleSheet, Text, View } from 'react-native';

import { colors, spacing, typography } from '@/theme/theme';

interface SectionHeaderProps {
  title: string;
  subtitle?: string;
  trailing?: string;
}

export function SectionHeader({ title, subtitle, trailing }: SectionHeaderProps) {
  return (
    <View style={styles.wrap}>
      <View style={styles.row}>
        <Text style={styles.title}>{title}</Text>
        {trailing ? <Text style={styles.trailing}>{trailing}</Text> : null}
      </View>
      {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 2 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { ...typography.heading, color: colors.text },
  trailing: { ...typography.captionStrong, color: colors.textMuted },
  subtitle: { ...typography.caption, color: colors.textMuted, marginTop: spacing.xs },
});
