import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';

import { Bi, T, tr } from '@/lib/i18n';
import { theme } from '@/lib/store';

// Shown once per launch: a bold "JEJAK MASJID" wordmark over a slow-moving
// gradient, with an Enter button and Map / Passport shortcuts — the KL Flow feel.
const WORDMARK = Platform.OS === 'web' ? ('"Rubik Mono One", system-ui, sans-serif' as unknown as string) : undefined;

export function Landing({ onEnter }: { onEnter: () => void }) {
  const { width } = useWindowDimensions();
  const drift = useRef(new Animated.Value(0)).current;
  const rise = useRef(new Animated.Value(0)).current;
  const [reduce, setReduce] = useState(false);

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then((r) => {
      setReduce(r);
      if (r) {
        rise.setValue(1);
        return;
      }
      Animated.timing(rise, { toValue: 1, duration: 700, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
      Animated.loop(
        Animated.sequence([
          Animated.timing(drift, { toValue: 1, duration: 9000, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
          Animated.timing(drift, { toValue: 0, duration: 9000, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        ]),
      ).start();
    });
  }, [drift, rise]);

  const shift = drift.interpolate({ inputRange: [0, 1], outputRange: [-30, 30] });
  const go = (path: '/' | '/passport') => {
    onEnter();
    if (path !== '/') router.push(path);
  };

  const size = Math.min(54, Math.max(34, width / 7.2));

  return (
    <View style={styles.fill} pointerEvents="box-none">
      {/* Layered gradient-like bands that drift slowly behind the wordmark */}
      <View style={[styles.fill, { backgroundColor: theme.night }]} />
      <Animated.View style={[styles.glow, styles.glowA, { transform: [{ translateX: shift }] }]} />
      <Animated.View style={[styles.glow, styles.glowB, { transform: [{ translateX: Animated.multiply(shift, -1) }] }]} />
      <View style={styles.grid} pointerEvents="none">
        {Array.from({ length: 7 }).map((_, i) => (
          <Text key={i} style={styles.gridRow}>🕌 🕌 🕌 🕌 🕌 🕌</Text>
        ))}
      </View>

      <Animated.View
        style={[
          styles.center,
          { opacity: rise, transform: [{ translateY: rise.interpolate({ inputRange: [0, 1], outputRange: [24, 0] }) }] },
        ]}
      >
        <Text style={styles.eyebrow}>EVERY MASJID · YOUR PASSPORT · WORLDWIDE</Text>
        <Text style={[styles.wordmark, { fontFamily: WORDMARK, fontSize: size, lineHeight: size * 1.08 }]}>
          JEJAK{'\n'}MASJID
        </Text>
        <Bi t={T.landingTagline} center style={styles.tagline} />

        <Pressable style={styles.enter} onPress={() => go('/')}>
          <Text style={styles.enterText}>{tr(T.landingEnter)}</Text>
        </Pressable>

        <View style={styles.shortcuts}>
          <Pressable style={styles.chip} onPress={() => go('/')}>
            <Text style={styles.chipText}>🕌 {tr(T.landingMap)}</Text>
          </Pressable>
          <Pressable style={styles.chip} onPress={() => go('/passport')}>
            <Text style={styles.chipText}>📖 {tr(T.landingPassport)}</Text>
          </Pressable>
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
  glow: { position: 'absolute', width: 520, height: 520, borderRadius: 260, opacity: 0.55 },
  glowA: { top: -120, left: -120, backgroundColor: theme.green },
  glowB: { bottom: -140, right: -140, backgroundColor: theme.gold },
  grid: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, opacity: 0.05, justifyContent: 'space-around' },
  gridRow: { fontSize: 30, letterSpacing: 10, textAlign: 'center' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 28 },
  eyebrow: { color: theme.gold, fontSize: 11, fontWeight: '700', letterSpacing: 2, marginBottom: 16, textAlign: 'center' },
  wordmark: { color: '#fff', fontWeight: '900', textAlign: 'center', letterSpacing: 1 },
  tagline: { color: '#C9D4CE', fontSize: 15, marginTop: 14 },
  enter: {
    marginTop: 34,
    backgroundColor: theme.green,
    paddingVertical: 15,
    paddingHorizontal: 64,
    borderRadius: 16,
    shadowColor: theme.green,
    shadowOpacity: 0.5,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 4 },
  },
  enterText: { color: '#fff', fontSize: 18, fontWeight: '800', letterSpacing: 1 },
  shortcuts: { flexDirection: 'row', gap: 12, marginTop: 18 },
  chip: {
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.25)',
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 24,
  },
  chipText: { color: '#fff', fontSize: 14, fontWeight: '700' },
});
