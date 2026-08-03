import { Tabs } from 'expo-router';
import { StyleSheet, Text } from 'react-native';

import { colors, typography } from '@/theme/theme';

function icon(glyph: string) {
  return function TabIcon({ color }: { color: string }) {
    return <Text style={[styles.icon, { color }]}>{glyph}</Text>;
  };
}

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.border },
        tabBarLabelStyle: typography.micro,
        sceneStyle: { backgroundColor: colors.background },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Plan', tabBarIcon: icon('🗓️') }} />
      <Tabs.Screen name="discover" options={{ title: 'Discover', tabBarIcon: icon('✨') }} />
      <Tabs.Screen name="shopping" options={{ title: 'Shopping', tabBarIcon: icon('🛒') }} />
      <Tabs.Screen name="profile" options={{ title: 'Profile', tabBarIcon: icon('👤') }} />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  icon: { fontSize: 20 },
});
