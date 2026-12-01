import { Tabs } from 'expo-router';
import { Text } from 'react-native';
import type { ColorValue } from 'react-native';

import { Bi, T } from '@/lib/i18n';
import type { Pair } from '@/lib/i18n';
import { theme } from '@/lib/store';

function Icon({ emoji, focused }: { emoji: string; focused: boolean }) {
  return <Text style={{ fontSize: 20, opacity: focused ? 1 : 0.5 }}>{emoji}</Text>;
}

// Tab label in the app's bilingual style: English, Malay in small italics below.
const label = (t: Pair) => ({ color }: { color: ColorValue }) => (
  <Bi t={t} center style={{ fontSize: 11, fontWeight: '600', color }} />
);

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: theme.green,
        headerTintColor: theme.green,
      }}
    >
      <Tabs.Screen name="index" options={{ headerShown: false, tabBarLabel: label(T.map), tabBarIcon: ({ focused }) => <Icon emoji="🕌" focused={focused} /> }} />
      <Tabs.Screen name="explore" options={{ headerShown: false, tabBarLabel: label(T.explore), tabBarIcon: ({ focused }) => <Icon emoji="✦" focused={focused} /> }} />
      <Tabs.Screen name="komuniti" options={{ title: T.community[0], headerTitle: () => <Header t={T.community} />, tabBarLabel: label(T.community), tabBarIcon: ({ focused }) => <Icon emoji="👥" focused={focused} /> }} />
      <Tabs.Screen name="wall" options={{ title: T.wall[0], headerTitle: () => <Header t={T.wall} />, tabBarLabel: label(T.wall), tabBarIcon: ({ focused }) => <Icon emoji="🖼️" focused={focused} /> }} />
      <Tabs.Screen name="passport" options={{ title: T.passport[0], headerTitle: () => <Header t={T.passport} />, tabBarLabel: label(T.passport), tabBarIcon: ({ focused }) => <Icon emoji="📖" focused={focused} /> }} />
    </Tabs>
  );
}

function Header({ t, color = theme.text }: { t: Pair; color?: string }) {
  return <Bi t={t} center style={{ fontSize: 17, fontWeight: '700', color }} />;
}
