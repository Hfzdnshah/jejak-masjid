import * as Location from 'expo-location';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { qiblaBearing } from '@/lib/prayer';
import { Bi, fmt, T, tr, useLang } from '@/lib/i18n';
import { theme, useStore } from '@/lib/store';

const KL = { latitude: 3.139, longitude: 101.6869 };

export default function QiblaScreen() {
  useLang();
  const { location } = useStore();
  const here = location ?? KL;
  const bearing = qiblaBearing(here.latitude, here.longitude);

  const [heading, setHeading] = useState<number | null>(null);
  const [accuracy, setAccuracy] = useState(3);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let sub: Location.LocationSubscription | null = null;
    Location.watchHeadingAsync(
      (h) => {
        setHeading(h.trueHeading >= 0 ? h.trueHeading : h.magHeading);
        setAccuracy(h.accuracy);
      },
      () => setFailed(true),
    )
      .then((s) => (sub = s))
      .catch(() => setFailed(true));
    // Browsers have no compass here and say nothing about it: stop waiting and show the bearing.
    const giveUp = setTimeout(() => setHeading((h) => { if (h == null) setFailed(true); return h; }), 4000);
    return () => { clearTimeout(giveUp); sub?.remove(); };
  }, []);

  // How far to turn: 0 means you are facing the Qibla.
  const turn = heading == null ? null : ((bearing - heading + 540) % 360) - 180;
  const facing = turn != null && Math.abs(turn) <= 5;

  return (
    <View style={styles.container}>
      <Bi t={facing ? T.facingQibla : T.qiblaDirection} center style={styles.title} />
      <Bi
        center
        style={styles.sub}
        t={location ? fmt(T.fromNorth, { d: Math.round(bearing) }) : [`${fmt(T.fromNorth, { d: Math.round(bearing) })[0]} (${T.fromKL[0]})`, `${fmt(T.fromNorth, { d: Math.round(bearing) })[1]} (${T.fromKL[1]})`]}
      />

      <View style={[styles.dial, facing && styles.dialOn]}>
        {/* The dial turns with the phone so the arrow always points at the Kaabah. */}
        <View style={[styles.rose, { transform: [{ rotate: `${-(heading ?? 0)}deg` }] }]}>
          <Text style={[styles.n, { top: 8 }]}>{tr(T.north)}</Text>
          <View style={[styles.arrowWrap, { transform: [{ rotate: `${bearing}deg` }] }]}>
            <View style={[styles.arrow, facing && { backgroundColor: theme.gold }]} />
            {/* The Kaabah: a black cube with its gold band */}
            <View style={styles.kaabah}><View style={styles.band} /></View>
          </View>
        </View>
        <View style={styles.marker} />
      </View>

      <Bi
        center
        style={styles.help}
        t={
          failed ? T.noCompass
          : heading == null ? T.startingCompass
          : facing ? T.youAreFacing
          : fmt(turn! > 0 ? T.turnRight : T.turnLeft, { d: Math.abs(Math.round(turn!)) })
        }
      />
      {accuracy < 2 && !failed && (
        <Bi t={T.calibrate} center style={styles.warn} containerStyle={{ marginTop: 12 }} />
      )}
    </View>
  );
}

const D = 280;
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.bg, alignItems: 'center', padding: 24 },
  title: { fontSize: 26, fontWeight: '700', color: theme.text, marginTop: 8 },
  sub: { color: theme.muted, marginTop: 4 },
  dial: {
    width: D, height: D, borderRadius: D / 2, marginTop: 32, backgroundColor: theme.card,
    borderWidth: 3, borderColor: theme.border, alignItems: 'center', justifyContent: 'center',
  },
  dialOn: { borderColor: theme.gold },
  rose: { width: D, height: D, alignItems: 'center', justifyContent: 'center' },
  n: { position: 'absolute', fontWeight: '700', color: theme.muted },
  arrowWrap: { position: 'absolute', width: D, height: D, alignItems: 'center' },
  arrow: { width: 6, height: D / 2 - 40, marginTop: 40, backgroundColor: theme.green, borderRadius: 3 },
  kaabah: { position: 'absolute', top: 14, width: 26, height: 26, borderRadius: 3, backgroundColor: theme.text },
  band: { marginTop: 6, height: 4, backgroundColor: theme.gold },
  marker: { position: 'absolute', top: -12, width: 0, height: 0, borderLeftWidth: 10, borderRightWidth: 10,
    borderBottomWidth: 14, borderLeftColor: 'transparent', borderRightColor: 'transparent', borderBottomColor: theme.text },
  help: { marginTop: 28, maxWidth: 320, fontSize: 18, fontWeight: '700', color: theme.green, textAlign: 'center' },
  warn: { marginTop: 12, color: theme.muted, textAlign: 'center', lineHeight: 20 },
});
