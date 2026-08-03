import { ReactNode } from 'react';
import { ScrollView, StyleSheet, View, ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, spacing } from '@/theme/theme';

interface ScreenProps {
  children: ReactNode;
  scroll?: boolean;
  /** Extra bottom padding so content clears a pinned footer. */
  footerSpace?: number;
  style?: ViewStyle;
  testID?: string;
}

export function Screen({ children, scroll = false, footerSpace = 0, style, testID }: ScreenProps) {
  const insets = useSafeAreaInsets();
  const padding = {
    paddingTop: insets.top + spacing.md,
    paddingBottom: insets.bottom + spacing.lg + footerSpace,
  };

  if (scroll) {
    return (
      <ScrollView
        testID={testID}
        style={styles.flex}
        contentContainerStyle={[styles.content, padding, style]}
        keyboardShouldPersistTaps="handled"
      >
        {children}
      </ScrollView>
    );
  }

  return (
    <View testID={testID} style={[styles.flex, styles.content, padding, style]}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.background },
  content: { paddingHorizontal: spacing.lg, backgroundColor: colors.background },
});
