import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { useHerbiStore } from '@/store/useHerbiStore';
import { colors, spacing, typography } from '@/theme/theme';

export default function RootLayout() {
  const hydrated = useHerbiStore((state) => state.hydrated);

  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      {hydrated ? (
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: colors.background },
          }}
        >
          <Stack.Screen name="index" />
          <Stack.Screen name="onboarding" />
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="recipe/[id]" options={{ presentation: 'modal' }} />
        </Stack>
      ) : (
        <Splash />
      )}
    </SafeAreaProvider>
  );
}

/** Shown for the moment it takes to read the saved plan back off the device. */
function Splash() {
  return (
    <View testID="splash" style={styles.splash}>
      <Text style={styles.logo}>herbi</Text>
      <Text style={styles.tagline}>La cena, resuelta.</Text>
      <ActivityIndicator color={colors.surface} style={styles.spinner} />
    </View>
  );
}

const styles = StyleSheet.create({
  splash: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primary },
  logo: { ...typography.display, fontSize: 44, color: colors.surface, letterSpacing: -1.2 },
  tagline: { ...typography.body, color: colors.accentSoft, marginTop: spacing.sm },
  spinner: { marginTop: spacing.xl },
});
