import { router } from 'expo-router';
import { useEffect, useRef } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { Icon } from '@/components/Icon';
import { Stamp } from '@/components/Stamp';
import { Tap } from '@/components/Tap';
import { Bi, T } from '@/lib/i18n';
import { theme } from '@/lib/store';

// Shown once per launch: the "JEJAK MASJID" wordmark on a passport page, with stamps
// landing around it. Enter opens the map; Map and Passport are shortcuts.
const WORDMARK = Platform.OS === 'web' ? ('"Rubik Mono One", system-ui, sans-serif' as unknown as string) : undefined;

// Sample stamps, drawn by the same code as real ones. Position is the centre, as a
// share of the screen; the hours give each its colour.
const SAMPLES = [
  { id: 'landing-a', hour: 6, x: 0.12, y: 0.1, size: 190 },
  { id: 'landing-b', hour: 13, x: 0.84, y: 0.14, size: 210 },
  { id: 'landing-c', hour: 19, x: 0.44, y: 0.23, size: 120 },
  { id: 'landing-d', hour: 21, x: 0.1, y: 0.85, size: 200 },
  { id: 'landing-e', hour: 9, x: 0.58, y: 0.93, size: 170 },
  { id: 'landing-f', hour: 17, x: 0.96, y: 0.78, size: 150 },
].map((s) => ({ ...s, at: new Date(2026, 0, 6, s.hour).toISOString() }));

export function Landing({ onEnter }: { onEnter: () => void }) {
  const { width, height } = useWindowDimensions();
  const drops = useRef(SAMPLES.map(() => new Animated.Value(0))).current;

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then((reduce) => {
      if (reduce) {
        drops.forEach((d) => d.setValue(1));
        return;
      }
      // One after the other, like stamps pressed onto a page. Then still.
      Animated.stagger(90, drops.map((d) => Animated.timing(d, { toValue: 1, duration: 240, easing: Easing.out(Easing.cubic), useNativeDriver: true }))).start();
    });
  }, [drops]);

  const go = (path: '/' | '/passport') => {
    onEnter();
    if (path !== '/') router.push(path);
  };

  const size = Math.min(54, Math.max(34, width / 7.2));

  return (
    <View style={styles.page}>
      <View style={styles.fill} pointerEvents="none" aria-hidden>
        {SAMPLES.map((s, i) => (
          <Animated.View
            key={s.id}
            style={{
              position: 'absolute', left: s.x * width - s.size / 2, top: s.y * height - s.size / 2,
              opacity: drops[i], transform: [{ scale: drops[i].interpolate({ inputRange: [0, 1], outputRange: [1.35, 1] }) }],
            }}
          >
            <Stamp masjidId={s.id} name="" at={s.at} size={s.size} />
          </Animated.View>
        ))}
      </View>

      <Text accessibilityRole="header" style={[styles.wordmark, { fontFamily: WORDMARK, fontSize: size, lineHeight: size * 1.08 }]}>
        JEJAK{'\n'}MASJID
      </Text>
      <Bi t={T.landingTagline} center style={styles.tagline} />

      <Tap style={styles.enter} onPress={() => go('/')}>
        <Bi t={T.landingEnter} center style={styles.enterText} />
      </Tap>

      <View style={styles.shortcuts}>
        <Tap style={styles.shortcut} onPress={() => go('/')}>
          <Icon name="masjid" color={theme.green} />
          <Bi t={T.landingMap} style={styles.shortcutText} />
        </Tap>
        <Tap style={styles.shortcut} onPress={() => go('/passport')}>
          <Icon name="passport" color={theme.green} />
          <Bi t={T.landingPassport} style={styles.shortcutText} />
        </Tap>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 28, backgroundColor: theme.bg, overflow: 'hidden' },
  fill: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
  wordmark: { color: theme.green, fontWeight: '700', textAlign: 'center' },
  tagline: { color: theme.text, fontSize: 16, marginTop: 14 },
  enter: { marginTop: 28, minHeight: 52, minWidth: 200, justifyContent: 'center', backgroundColor: theme.green, borderRadius: 12 },
  enterText: { color: 'white', fontSize: 18, fontWeight: '700' },
  shortcuts: { flexDirection: 'row', gap: 12, marginTop: 10 },
  shortcut: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 48, paddingHorizontal: 14 },
  shortcutText: { color: theme.green, fontSize: 15, fontWeight: '700' },
});
