import { router } from 'expo-router';
import { useMemo } from 'react';
import { FlatList, Pressable, ScrollView, Share, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { Stamp } from '@/components/Stamp';
import { countriesOf, flag } from '@/lib/countries';
import { isRamadanSeason } from '@/lib/ramadan';
import { normaliseState, STATES } from '@/lib/states';
import { computeBadges } from '@/lib/badges';
import { Bi, fmt, T, tr } from '@/lib/i18n';
import type { Pair } from '@/lib/i18n';
import { theme, useStore } from '@/lib/store';
import type { Visit } from '@/lib/types';

export default function PassportScreen() {
  const { visits } = useStore();
  const { width } = useWindowDimensions();
  const stampSize = Math.floor((width - 32 - 20) / 3);

  // One stamp per masjid: the latest visit's, so its colour shows when you were last there.
  // The masjid page keeps every stamp from every visit.
  const stamps = useMemo(() => {
    const seen = new Map<string, Visit>();
    [...visits].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).forEach((v) => {
      if (!seen.has(v.masjidId)) seen.set(v.masjidId, v);
    });
    return [...seen.values()];
  }, [visits]);

  const statesVisited = useMemo(
    () => new Set(stamps.map((s) => normaliseState(s.state)).filter(Boolean) as string[]),
    [stamps],
  );
  // Older check-ins saved before countries existed count as Malaysia when they have a Malaysian state.
  const countries = useMemo(
    () => countriesOf(stamps.map((s) => (s.countryCode ? s : { ...s, countryCode: normaliseState(s.state) && STATES.includes(normaliseState(s.state)!) ? 'MY' : null, country: 'Malaysia' }))),
    [stamps],
  );
  const inMalaysia = countries.some((c) => c.code === 'MY');
  const visitCount = (mid: string) => visits.filter((v) => v.masjidId === mid).length;
  const badges = useMemo(() => computeBadges(visits), [visits]);
  const earned = badges.filter((b) => b.progress >= b.goal).length;
  const jumaat = visits.filter((v) => v.prayer === 'Jumaat').length;
  const terawih = visits.filter((v) => v.prayer === 'Terawih').length;

  // Share card is about places and travel, not prayer counts, to avoid showing off.
  const share = () =>
    Share.share({
      message: tr(fmt(T.shareMsgGlobal, { n: stamps.length, c: countries.length })),
    });

  return (
    <FlatList
      style={{ backgroundColor: theme.bg }}
      contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
      data={stamps}
      keyExtractor={(v) => v.masjidId}
      numColumns={3}
      columnWrapperStyle={{ gap: 10 }}
      ListHeaderComponent={
        <View>
          <View style={styles.stats}>
            <Stat value={stamps.length} label={T.masjids} />
            <Stat value={countries.length} label={T.countries} />
            <Stat value={jumaat} label={T.fridays} />
          </View>
          {isRamadanSeason() && (
          <Pressable style={styles.ramadanButton} onPress={() => router.push('/ramadan')}>
            <Bi t={['🌙 ' + T.ramadanMode[0], T.ramadanMode[1]]} style={styles.ramadanText} />
            <Bi t={terawih > 0 ? fmt(T.terawihCount, { n: terawih }) : T.trackTerawih} style={styles.ramadanSub} containerStyle={{ marginTop: 4 }} />
          </Pressable>
          )}

          <Bi t={[`${T.badges[0]} · ${earned}/${badges.length}`, T.badges[1]]} style={styles.section} />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
            {badges.map((b) => {
              const done = b.progress >= b.goal;
              return (
                <View key={b.id} style={[styles.badge, done && styles.badgeOn]}>
                  <Text style={[styles.badgeIcon, !done && { opacity: 0.35 }]}>{done ? '🏅' : '🔒'}</Text>
                  <Bi t={b.title} style={[styles.badgeTitle, done && { color: 'white' }]} />
                  <Bi t={b.hint} style={[styles.badgeHint, done && { color: '#FFF4CF' }]} containerStyle={{ marginTop: 4 }} />
                  {!done && (
                    <View style={styles.bar}>
                      <View style={[styles.barFill, { width: `${(b.progress / b.goal) * 100}%` }]} />
                    </View>
                  )}
                </View>
              );
            })}
          </ScrollView>

          <Bi t={T.countries} style={styles.section} />
          {countries.length ? (
            <View style={styles.states}>
              {countries.map((c) => (
                <Text key={c.code} style={[styles.state, styles.stateOn]}>{flag(c.code)} {c.name}</Text>
              ))}
            </View>
          ) : (
            <Bi t={T.noCountries} style={styles.empty} />
          )}

          {inMalaysia && <Bi t={T.malaysiaStates} style={styles.section} />}
          {inMalaysia && <View style={styles.states}>
            {STATES.map((s) => {
              const on = statesVisited.has(s);
              return (
                <Text key={s} style={[styles.state, on && styles.stateOn]}>
                  {on ? '✓ ' : ''}
                  {s}
                </Text>
              );
            })}
          </View>}

          <View style={styles.sectionRow}>
            <Bi t={T.myStamps} style={styles.section} />
            {stamps.length > 0 && (
              <Pressable onPress={share}>
                <Bi t={T.share} style={styles.shareText} />
              </Pressable>
            )}
          </View>
        </View>
      }
      ListEmptyComponent={
        <Bi t={T.noStamps} center style={styles.empty} />
      }
      renderItem={({ item }) => (
        <Pressable
          style={styles.stampCard}
          onPress={() => router.push({ pathname: '/masjid/[id]', params: { id: item.masjidId } })}
        >
          <Stamp
            masjidId={item.masjidId}
            name={item.masjidName}
            prayer={item.prayer}
            at={item.createdAt}
            date={new Date(item.createdAt).toLocaleDateString('en-MY', { day: 'numeric', month: 'short', year: 'numeric' })}
            size={stampSize}
          />
          <Text style={styles.stampName} numberOfLines={2}>
            {item.masjidName}
          </Text>
          {visitCount(item.masjidId) > 1 && <Text style={styles.stampDate}>×{visitCount(item.masjidId)}</Text>}
        </Pressable>
      )}
    />
  );
}

function Stat({ value, label }: { value: number; label: Pair }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statValue}>{value}</Text>
      <Bi t={label} center style={styles.statLabel} />
    </View>
  );
}

const styles = StyleSheet.create({
  stats: { flexDirection: 'row', gap: 10 },
  stat: {
    flex: 1,
    backgroundColor: theme.green,
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
  },
  statValue: { color: 'white', fontSize: 26, fontWeight: '800' },
  statLabel: { color: '#CFE6DB', marginTop: 2 },
  ramadanButton: {
    marginTop: 12,
    backgroundColor: theme.night,
    borderRadius: 14,
    padding: 14,
  },
  ramadanText: { color: theme.gold, fontWeight: '800', fontSize: 16 },
  ramadanSub: { color: '#B9C4D6', marginTop: 2 },
  section: { fontSize: 17, fontWeight: '800', color: theme.text, marginTop: 22, marginBottom: 10 },
  sectionRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' },
  shareText: { color: theme.green, fontWeight: '700', marginBottom: 10 },
  states: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  state: {
    fontSize: 12,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: theme.card,
    borderWidth: 1,
    borderColor: theme.border,
    color: theme.muted,
    overflow: 'hidden',
  },
  stateOn: { backgroundColor: theme.gold, borderColor: theme.gold, color: 'white', fontWeight: '700' },
  badge: { width: 140, backgroundColor: theme.card, borderRadius: 14, padding: 12, borderWidth: 1, borderColor: theme.border },
  badgeOn: { backgroundColor: theme.gold, borderColor: theme.gold },
  badgeIcon: { fontSize: 26 },
  badgeTitle: { fontWeight: '800', color: theme.text, marginTop: 6 },
  badgeHint: { fontSize: 12, color: theme.muted, marginTop: 2, lineHeight: 16 },
  bar: { height: 5, backgroundColor: theme.greenLight, borderRadius: 3, marginTop: 8, overflow: 'hidden' },
  barFill: { height: 5, backgroundColor: theme.green },
  empty: { color: theme.muted, textAlign: 'center', marginTop: 24, lineHeight: 20 },
  stampCard: { flex: 1 / 3, alignItems: 'center', marginBottom: 14 },
  stampImage: { width: '100%', aspectRatio: 1, borderRadius: 8 },
  stampPlaceholder: { backgroundColor: theme.greenLight, alignItems: 'center', justifyContent: 'center' },
  stampName: { fontSize: 12, fontWeight: '700', color: theme.text, marginTop: 6, textAlign: 'center' },
  stampDate: { fontSize: 11, color: theme.muted, marginTop: 2 },
});
