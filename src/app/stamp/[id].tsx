import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, ActivityIndicator, Animated, Easing, Image, StyleSheet, Text, View } from 'react-native';

import { Tap } from '@/components/Tap';
import { Stamp } from '@/components/Stamp';
import { Bi, fmt, T, tr } from '@/lib/i18n';
import { SLOTS, stampDesign } from '@/lib/stampDesign';
import { theme, useStore } from '@/lib/store';
import { lastVisitXp } from '@/lib/xp';

// Shown right after a check-in: the masjid's own stamp lands on the page.
export default function StampReveal() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { visits } = useStore();
  const visit = visits.find((v) => v.id === id);

  const scale = useRef(new Animated.Value(1.8)).current;
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then((reduce) => {
      if (reduce) {
        scale.setValue(1);
        opacity.setValue(1);
        return;
      }
      // A quick "thunk", like a rubber stamp pressed onto paper.
      Animated.parallel([
        Animated.timing(opacity, { toValue: 1, duration: 160, useNativeDriver: true }),
        Animated.sequence([
          Animated.timing(scale, { toValue: 0.92, duration: 260, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
          Animated.spring(scale, { toValue: 1, friction: 4, tension: 120, useNativeDriver: true }),
        ]),
      ]).start();
    });
  }, [scale, opacity]);

  // After a refresh the saved visits take a moment to load; only then is it really missing.
  const [waited, setWaited] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setWaited(true), 1500);
    return () => clearTimeout(t);
  }, []);
  const leave = () => (router.canGoBack() ? router.back() : router.replace('/'));

  if (!visit) {
    return (
      <View style={styles.container}>
        {waited ? (
          <>
            <Bi t={T.stampMissing} center style={styles.sub} />
            <Tap style={[styles.button, { flex: 0, marginTop: 20, paddingHorizontal: 28 }]} onPress={() => router.replace('/passport')}>
              <Bi t={T.viewPassport} center style={styles.buttonText} />
            </Tap>
          </>
        ) : (
          <ActivityIndicator color={theme.green} />
        )}
      </View>
    );
  }

  // First visit to this masjid, or a new special edition of its stamp?
  const earlier = visits.filter((v) => v.masjidId === visit.masjidId && v.id !== visit.id);
  const isNew = earlier.length === 0;
  const design = stampDesign(visit.masjidId, visit.prayer, visit.createdAt);
  const edition = design.edition;
  const slotName = SLOTS[design.slot].name;
  const newEdition = !!edition && !earlier.some((v) => v.prayer === visit.prayer);
  const date = new Date(visit.createdAt).toLocaleDateString('en-MY', { day: 'numeric', month: 'short', year: 'numeric' });

  return (
    <View style={styles.container}>
      <Bi t={isNew ? T.newStamp : T.stampAgain} center style={styles.title} />
      <Bi t={[visit.masjidName, visit.masjidName]} center style={styles.sub} />
      <Bi t={fmt(T.visitNth, { n: earlier.length + 1 })} center style={styles.nth} />
      {(() => {
        const earned = lastVisitXp(visits);
        return earned ? <Text style={styles.xpBadge}>{tr(fmt(T.xpPlus, { n: earned.total }))}</Text> : null;
      })()}

      <Animated.View style={[styles.stamp, { opacity, transform: [{ scale }] }]}>
        <Stamp masjidId={visit.masjidId} name={visit.masjidName} prayer={visit.prayer} date={date} at={visit.createdAt} size={250} />
      </Animated.View>

      {newEdition && edition ? (
        <Bi t={[`${T.newEdition[0]}: ${edition[0]}`, `${T.newEdition[1]}: ${edition[1]}`]} center style={styles.edition} />
      ) : (
        <Bi t={[fmt(T.slotStamp, { s: slotName[0] })[0], fmt(T.slotStamp, { s: slotName[1].toLowerCase() })[1]]} center style={[styles.edition, { color: design.ink === '#E2C15A' ? '#14213D' : design.ink }]} />
      )}
      {isNew && <Bi t={T.stampUnique} center style={[styles.note, { marginTop: 6 }]} />}

      {visit.photoUri && (
        <View style={styles.photoRow}>
          <Image alt="" source={{ uri: visit.photoUri }} style={styles.photo} />
          <Bi t={T.photoOnWall} style={styles.note} containerStyle={{ flex: 1 }} />
        </View>
      )}

      <View style={styles.buttons}>
        <Tap style={[styles.button, styles.soft]} onPress={() => router.replace('/passport')}>
          <Bi t={T.viewPassport} center style={[styles.buttonText, { color: theme.green }]} />
        </Tap>
        <Tap style={styles.button} onPress={leave}>
          <Bi t={T.done} center style={styles.buttonText} />
        </Tap>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.bg, alignItems: 'center', justifyContent: 'center', padding: 24 },
  title: { fontSize: 28, fontWeight: '700', color: theme.text },
  sub: { color: theme.muted, marginTop: 4, fontSize: 15 },
  stamp: { marginVertical: 28 },
  nth: { color: theme.green, fontWeight: '700', marginTop: 6 },
  xpBadge: { color: theme.goldText, fontWeight: '700', fontSize: 18, marginTop: 6 },
  edition: { color: theme.goldText, fontWeight: '700', fontSize: 15 },
  note: { color: theme.muted, fontSize: 14, lineHeight: 20 },
  photoRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 20, alignSelf: 'stretch' },
  photo: { width: 52, height: 52, borderRadius: 10 },
  buttons: { flexDirection: 'row', gap: 10, marginTop: 24, alignSelf: 'stretch' },
  button: { flex: 1, backgroundColor: theme.green, borderRadius: 12, minHeight: 48, justifyContent: 'center', alignItems: 'center' },
  soft: { backgroundColor: theme.greenLight },
  buttonText: { color: 'white', fontWeight: '700' },
});
