import '@/lib/webSetup'; // web only: fit the screen like an app
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { View } from 'react-native';

import { Landing } from '@/components/Landing';
import { AuthProvider } from '@/lib/auth';
import { Bi, LangProvider, T } from '@/lib/i18n';
import type { Pair } from '@/lib/i18n';
import { StoreProvider, theme } from '@/lib/store';
import { CloudSync } from '@/lib/sync';

// Show the landing once per app launch. A refresh or a shared link that opens on a
// particular screen goes straight there.
const openedDeep = typeof window !== 'undefined' && !!window.location && !/^\/(jejak-masjid\/?)?$/.test(window.location.pathname);
let introSeen = openedDeep;

// Screen titles in the bilingual style.
const h = (t: Pair, color: string = theme.text) => () => (
  <Bi t={t} center style={{ fontSize: 17, fontWeight: '700', color }} />
);

export default function RootLayout() {
  const [showIntro, setShowIntro] = useState(!introSeen);
  const dismissIntro = () => { introSeen = true; setShowIntro(false); };
  return (
    <LangProvider>
    <AuthProvider>
    <StoreProvider>
      <CloudSync />
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerTintColor: theme.green, headerStyle: { backgroundColor: theme.bg }, headerShadowVisible: false, contentStyle: { backgroundColor: theme.bg } }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen
          name="checkin/[id]"
          options={{ presentation: 'modal', headerTitle: h(T.checkIn) }}
        />
        <Stack.Screen
          name="add-masjid"
          options={{ presentation: 'modal', headerTitle: h(T.addMasjid) }}
        />
        <Stack.Screen name="photo/[id]" options={{ title: '' }} />
        <Stack.Screen name="stamp/[id]" options={{ presentation: 'fullScreenModal', headerShown: false }} />
        <Stack.Screen name="auth-callback" options={{ headerShown: false }} />
        <Stack.Screen name="login" options={{ presentation: 'modal', title: '' }} />
        <Stack.Screen name="user/[id]" options={{ title: '' }} />
        <Stack.Screen name="post/[id]" options={{ headerTitle: h(T.post) }} />
        <Stack.Screen name="qibla" options={{ headerTitle: h(T.qibla) }} />
        <Stack.Screen name="masjid/[id]" options={{ title: '' }} />
        <Stack.Screen
          name="ramadan"
          options={{
            headerTitle: h(T.ramadan, theme.gold),
            headerStyle: { backgroundColor: theme.night },
            headerTintColor: theme.gold,
          }}
        />
      </Stack>
      {showIntro && (
        <View accessibilityViewIsModal aria-modal style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}>
          <Landing onEnter={dismissIntro} />
        </View>
      )}
    </StoreProvider>
    </AuthProvider>
    </LangProvider>
  );
}
