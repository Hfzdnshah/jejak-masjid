import { useMemo } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import {
  RAMADAN_NIGHTS,
  daysUntilRamadan,
  nightDate,
  terawihByNight,
} from '@/lib/ramadan';
import { Bi, fmt, line, lines, T, tagPair } from '@/lib/i18n';
import { theme, useStore } from '@/lib/store';

export default function RamadanScreen() {
  const { visits } = useStore();
  const byNight = useMemo(() => terawihByNight(visits), [visits]);

  const nightsDone = byNight.size;
  const masjidCount = new Set([...byNight.values()].flat().map((v) => v.masjidId)).size;
  const countdown = daysUntilRamadan();

  return (
    <ScrollView style={{ backgroundColor: theme.night }} contentContainerStyle={styles.content}>
      <Text style={styles.moon}>🌙</Text>
      {countdown > 0 ? (
        <Bi t={fmt(T.daysUntil, { n: countdown })} center style={styles.heading} />
      ) : (
        <Text style={styles.heading}>Ramadan 1448</Text>
      )}
      <Bi t={T.ramadanHelp} center style={styles.sub} containerStyle={{ marginTop: 6 }} />

      <View style={styles.stats}>
        <View style={styles.stat}>
          <Text style={styles.statValue}>
            {nightsDone}/{RAMADAN_NIGHTS}
          </Text>
          <Bi t={T.nights} center style={styles.statLabel} />
        </View>
        <View style={styles.stat}>
          <Text style={styles.statValue}>{masjidCount}</Text>
          <Bi t={T.masjids} center style={styles.statLabel} />
        </View>
      </View>

      <View style={styles.grid}>
        {Array.from({ length: RAMADAN_NIGHTS }, (_, i) => i + 1).map((n) => {
          const done = byNight.get(n);
          const date = nightDate(n);
          return (
            <View key={n} style={[styles.night, done && styles.nightDone]}>
              <Text style={[styles.nightNum, done && styles.nightNumDone]}>{n}</Text>
              <Text style={[styles.nightDate, done && styles.nightNumDone]}>
                {date.getDate()}/{date.getMonth() + 1}
              </Text>
              {done && (
                <Text style={styles.nightMasjid} numberOfLines={2}>
                  {done[0].masjidName}
                </Text>
              )}
            </View>
          );
        })}
      </View>

      <Bi t={T.ramadanNote} center style={styles.footnote} containerStyle={{ marginTop: 24 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 20, paddingBottom: 48 },
  moon: { fontSize: 40, textAlign: 'center', marginTop: 8 },
  heading: { color: 'white', fontSize: 22, fontWeight: '800', textAlign: 'center', marginTop: 8 },
  sub: { color: '#B9C4D6', textAlign: 'center', marginTop: 6, lineHeight: 20 },
  stats: { flexDirection: 'row', gap: 10, marginTop: 20 },
  stat: {
    flex: 1,
    backgroundColor: '#1E2A44',
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
  },
  statValue: { color: theme.gold, fontSize: 26, fontWeight: '800' },
  statLabel: { color: '#B9C4D6', marginTop: 2 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 20 },
  night: {
    width: '18%',
    flexGrow: 1,
    minHeight: 70,
    backgroundColor: '#1E2A44',
    borderRadius: 10,
    padding: 6,
  },
  nightDone: { backgroundColor: theme.gold },
  nightNum: { color: 'white', fontWeight: '800', fontSize: 16 },
  nightNumDone: { color: theme.night },
  nightDate: { color: '#8D9AB0', fontSize: 11 },
  nightMasjid: { color: theme.night, fontSize: 10, marginTop: 4, fontWeight: '600' },
  footnote: { color: '#8D9AB0', fontSize: 12, textAlign: 'center', marginTop: 24, lineHeight: 18 },
});
