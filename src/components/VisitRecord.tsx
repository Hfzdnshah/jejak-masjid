import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { Stamp } from '@/components/Stamp';
import { ago, Bi, fmt, T, tr } from '@/lib/i18n';
import type { Pair } from '@/lib/i18n';
import { SLOTS, timeSlot, USUAL } from '@/lib/stampDesign';
import type { TimeSlot } from '@/lib/stampDesign';
import { theme } from '@/lib/store';
import type { Visit } from '@/lib/types';

const ORDER: TimeSlot[] = ['dawn', 'morning', 'midday', 'afternoon', 'dusk', 'night'];
const day = (iso: string) => new Date(iso).toLocaleDateString('en-MY', { day: 'numeric', month: 'short', year: 'numeric' });

/** How often you've been to one masjid, when, and every stamp you've collected there. */
export function VisitRecord({ masjidId, name, visits }: { masjidId: string; name: string; visits: Visit[] }) {
  const { width } = useWindowDimensions();
  if (visits.length === 0) return null;

  const sorted = [...visits].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const first = sorted[0];
  const last = sorted[sorted.length - 1];

  const bySlot = new Map<TimeSlot, number>();
  sorted.forEach((v) => bySlot.set(timeSlot(new Date(v.createdAt)), (bySlot.get(timeSlot(new Date(v.createdAt))) ?? 0) + 1));
  const usual = [...bySlot.entries()].sort((a, b) => b[1] - a[1])[0][0];
  const byPrayer = new Map<string, number>();
  sorted.forEach((v) => byPrayer.set(v.prayer, (byPrayer.get(v.prayer) ?? 0) + 1));

  const n = visits.length;
  const stampSize = Math.floor((width - 40 - 24) / 3);

  return (
    <View>
      <Bi t={T.visitRecord} style={styles.section} />
      <View style={styles.card}>
        <View style={styles.top}>
          <View style={styles.bigBox}>
            <Text style={styles.big}>{n}</Text>
            <Bi t={n === 1 ? T.visitWord : T.visitsWord} style={styles.bigLabel} />
          </View>
          <View style={{ flex: 1, gap: 8 }}>
            <View>
              <Bi t={T.firstVisit} style={styles.k} />
              <Text style={styles.v}>{day(first.createdAt)}</Text>
            </View>
            <View>
              <Bi t={T.lastVisit} style={styles.k} />
              <Text style={styles.v}>{day(last.createdAt)} · {tr(ago(last.createdAt))}</Text>
            </View>
          </View>
        </View>

        {/* Time-of-day bar: one segment per slot, as wide as its share of visits */}
        <Bi t={T.byTime} style={[styles.k, { marginTop: 16 }]} />
        <View style={styles.bar}>
          {ORDER.filter((s) => bySlot.get(s)).map((s) => (
            <View key={s} style={{ flex: bySlot.get(s)!, backgroundColor: SLOTS[s].ink === '#E2C15A' ? '#14213D' : SLOTS[s].ink }} />
          ))}
        </View>
        <View style={styles.legend}>
          {ORDER.filter((s) => bySlot.get(s)).map((s) => (
            <View key={s} style={styles.legendItem}>
              <View style={[styles.dot, { backgroundColor: SLOTS[s].ink === '#E2C15A' ? '#14213D' : SLOTS[s].ink }]} />
              <Text style={styles.legendText}>{tr(SLOTS[s].name)} {bySlot.get(s)}</Text>
            </View>
          ))}
        </View>
        <Bi t={USUAL[usual]} style={styles.usual} />

        <Bi t={T.byPrayer} style={[styles.k, { marginTop: 14 }]} />
        <View style={styles.chips}>
          {[...byPrayer.entries()].map(([p, c]) => (
            <Text key={p} style={styles.chip}>{p} ×{c}</Text>
          ))}
        </View>
      </View>

      <Bi t={T.stampBook} style={styles.section} />
      <Bi t={T.stampBookSub} style={styles.sub} containerStyle={{ marginBottom: 12 }} />
      <View style={styles.book}>
        {[...sorted].reverse().slice(0, 60).map((v, i) => (
          <View key={v.id} style={{ width: stampSize, alignItems: 'center' }}>
            <Stamp masjidId={masjidId} name={name} prayer={v.prayer} at={v.createdAt} date={day(v.createdAt)} size={stampSize} />
            <Text style={styles.no}>#{n - i}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { fontSize: 18, fontWeight: '800', color: theme.text, marginTop: 28, marginBottom: 10 },
  sub: { color: theme.muted, fontSize: 13 },
  card: { backgroundColor: theme.card, borderRadius: 16, padding: 16, borderWidth: 1, borderColor: theme.border },
  top: { flexDirection: 'row', gap: 16, alignItems: 'center' },
  bigBox: { width: 92, height: 92, borderRadius: 46, backgroundColor: theme.green, alignItems: 'center', justifyContent: 'center' },
  big: { color: 'white', fontSize: 34, fontWeight: '800', lineHeight: 38 },
  bigLabel: { color: '#CFE6DB', fontSize: 12 },
  k: { color: theme.muted, fontSize: 12 },
  v: { color: theme.text, fontWeight: '700', marginTop: 1 },
  bar: { flexDirection: 'row', height: 10, borderRadius: 5, overflow: 'hidden', marginTop: 6, gap: 2 },
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 8 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  legendText: { color: theme.text, fontSize: 12 },
  usual: { color: theme.text, marginTop: 10, fontWeight: '600' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 6 },
  chip: { backgroundColor: theme.greenLight, color: theme.green, fontWeight: '700', fontSize: 13, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8, overflow: 'hidden' },
  book: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  no: { color: theme.muted, fontSize: 12, marginTop: 4 },
});
