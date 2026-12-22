import { Tabs } from 'expo-router';
import type { ColorValue } from 'react-native';

import { Icon } from '@/components/Icon';
import type { IconName } from '@/components/Icon';
import { Bi, T } from '@/lib/i18n';
import type { Pair } from '@/lib/i18n';
import { theme } from '@/lib/store';

const icon = (name: IconName) => ({ color }: { color: ColorValue }) => <Icon name={name} size={24} color={color} />;

// Tab label in the language the user picked.
const label = (t: Pair) => ({ color }: { color: ColorValue }) => (
  <Bi t={t} center style={{ fontSize: 11, fontWeight: '600', color }} />
);

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: theme.green,
        tabBarInactiveTintColor: theme.muted,
        tabBarStyle: { backgroundColor: theme.card, borderTopColor: theme.border },
        headerTintColor: theme.green,
        headerStyle: { backgroundColor: theme.bg },
        headerShadowVisible: false,
      }}
    >
      <Tabs.Screen name="index" options={{ headerShown: false, tabBarLabel: label(T.map), tabBarIcon: icon('masjid') }} />
      <Tabs.Screen name="explore" options={{ headerShown: false, tabBarLabel: label(T.explore), tabBarIcon: icon('explore') }} />
      <Tabs.Screen name="komuniti" options={{ title: T.community[0], headerTitle: () => <Header t={T.community} />, tabBarLabel: label(T.community), tabBarIcon: icon('people') }} />
      <Tabs.Screen name="wall" options={{ title: T.wall[0], headerTitle: () => <Header t={T.wall} />, tabBarLabel: label(T.wall), tabBarIcon: icon('photo') }} />
      <Tabs.Screen name="passport" options={{ title: T.passport[0], headerTitle: () => <Header t={T.passport} />, tabBarLabel: label(T.passport), tabBarIcon: icon('passport') }} />
    </Tabs>
  );
}

function Header({ t, color = theme.text }: { t: Pair; color?: string }) {
  return <Bi t={t} center style={{ fontSize: 17, fontWeight: '700', color }} />;
}
