import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, ScrollView, Share, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { Tap } from '@/components/Tap';
import { EmptyStamp } from '@/components/EmptyStamp';
import { Icon } from '@/components/Icon';
import { Stamp } from '@/components/Stamp';
import { countriesOf, flag } from '@/lib/countries';
import { isRamadanSeason } from '@/lib/ramadan';
import { normaliseState, STATES } from '@/lib/states';
import { computeBadges } from '@/lib/badges';
import { Bi, fmt, T, tr } from '@/lib/i18n';
import type { Pair } from '@/lib/i18n';
import { theme, useStore } from '@/lib/store';
import { statsFromVisits } from '@/lib/xp';
import { streaksFromVisits } from '@/lib/streaks';
import type { Visit } from '@/lib/types';

const FIRST = 9; // stamps shown before "Show all"

export default function PassportScreen() {
  const [showAll, setShowAll] = useState(false);
  const { visits } = useStore();
  const { width } = useWindowDimensions();
  const stampSize = Math.min(150, Math.floor((width - 32 - 20) / 3));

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
  const g = useMemo(() => statsFromVisits(visits), [visits]);
  const streaks = useMemo(() => streaksFromVisits(visits), [visits]);
  const toNext: Pair | null = g.nextRank
    ? [`${(g.span - g.into).toLocaleString('en-MY')} XP to ${g.nextRank.name[0]}`, `${(g.span - g.into).toLocaleString('en-MY')} XP ke ${g.nextRank.name[1]}`]
    : null;

  // Share card is about places and travel, not prayer counts, to avoid showing off.
  const share = () =>
    Share.share({
      message: tr(fmt(T.shareMsgGlobal, { n: stamps.length, c: countries.length })),
    }).catch(() => {}); // closing the share sheet is not an error

  return (
    <FlatList
      style={{ backgroundColor: theme.bg }}
      contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
      data={showAll ? stamps : stamps.slice(0, FIRST)}
      keyExtractor={(v) => v.masjidId}
      numColumns={3}
      columnWrapperStyle={{ gap: 10 }}
      ListHeaderComponent={
        <View>
          <View style={styles.cover}>
            {stamps.length > 0 && (
              <>
                <View style={styles.coverTop}>
                  <Bi t={g.rank.name} style={styles.rankName} />
                  <Text style={styles.rankXp}>{g.xp.toLocaleString('en-MY')} XP</Text>
                </View>
                <View style={styles.xpBar}>
                  <View style={[styles.xpFill, { width: `${g.span ? Math.min(100, (g.into / g.span) * 100) : 100}%` }]} />
                </View>
                <View style={styles.coverTop}>
                  <Bi t={fmt(T.levelN, { n: g.level })} style={styles.coverText} />
                  <Bi t={toNext ?? T.topRank} style={styles.coverText} />
                </View>
              </>
            )}
            <View style={[styles.stats, stamps.length > 0 && styles.statsRule]}>
              <Stat value={stamps.length} label={T.masjids} />
              <Stat value={countries.length} label={T.countries} />
              <Stat value={jumaat} label={T.fridays} />
            </View>
          </View>

          {stamps.length > 0 && (
            <View style={styles.streaks}>
              <Streak value={streaks.daily} label={T.dayStreak} />
              <Streak value={streaks.jumaat} label={T.jumaatStreak} />
              <Streak value={streaks.subuh} label={T.subuhStreak} />
            </View>
          )}

          {isRamadanSeason() && (
            <Tap style={styles.ramadanButton} onPress={() => router.push('/ramadan')}>
              <Icon name="moon" size={24} color={theme.gold} />
              <View style={{ flex: 1 }}>
                <Bi t={T.ramadanMode} style={styles.ramadanText} />
                <Bi t={terawih > 0 ? fmt(T.terawihCount, { n: terawih }) : T.trackTerawih} style={styles.ramadanSub} />
              </View>
              <Icon name="right" color={theme.gold} />
            </Tap>
          )}

          <View style={styles.sectionRow}>
            <Bi t={T.myStamps} style={styles.section} />
            {stamps.length > 0 && (
              <Tap onPress={share} hitSlop={12}>
                <Bi t={T.share} style={styles.link} />
              </Tap>
            )}
          </View>
        </View>
      }
      ListEmptyComponent={
        <View>
          <View style={styles.blankRow}>
            {[0, 1, 2].map((i) => <EmptyStamp key={i} size={stampSize} />)}
          </View>
          <Bi t={T.noStamps} style={styles.empty} />
          <Tap style={styles.cta} onPress={() => router.navigate('/')}>
            <Bi t={T.findNearby} center style={styles.ctaText} />
          </Tap>
        </View>
      }
      renderItem={({ item }) => (
        <Tap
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
        </Tap>
      )}
      ListFooterComponent={
        <View>
          {stamps.length > FIRST && (
            <Tap style={styles.showAll} onPress={() => setShowAll((x) => !x)}>
              <Bi t={showAll ? T.showLess : fmt(T.showAll, { n: stamps.length })} center style={styles.link} />
            </Tap>
          )}

          <Bi t={[`${T.badges[0]}, ${earned} of ${badges.length}`, `${T.badges[1]}, ${earned} daripada ${badges.length}`]} style={styles.section} />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -16 }} contentContainerStyle={{ gap: 14, paddingHorizontal: 16 }}>
            {/* Earned first, then the ones closest to done */}
            {[...badges].sort((x, y) => y.progress / y.goal - x.progress / x.goal).map((b) => {
              const done = b.progress >= b.goal;
              return (
                <View key={b.id} style={styles.badge}>
                  <View style={[styles.seal, done && styles.sealOn]}>
                    {done ? <Icon name="check" size={28} color={theme.night} /> : <Text style={styles.sealText}>{b.progress}/{b.goal}</Text>}
                  </View>
                  <Bi t={b.title} center style={styles.badgeTitle} />
                  <Bi t={b.hint} center style={styles.badgeHint} />
                </View>
              );
            })}
          </ScrollView>

          <Bi t={T.countries} style={styles.section} />
          {countries.length ? (
            <View style={styles.places}>
              {countries.map((c) => (
                <Text key={c.code} style={[styles.place, styles.placeOn]}>{flag(c.code)} {c.name}</Text>
              ))}
            </View>
          ) : (
            <Bi t={T.noCountries} style={styles.empty} />
          )}

          {inMalaysia && <Bi t={T.malaysiaStates} style={styles.section} />}
          {inMalaysia && <View style={styles.places}>
            {STATES.map((s) => {
              const on = statesVisited.has(s);
              return (
                <Text key={s} style={[styles.place, on && styles.placeOn]}>
                  {on ? '✓ ' : ''}
                  {s}
                </Text>
              );
            })}
          </View>}
        </View>
      }
    />
  );
}

function Stat({ value, label }: { value: number; label: Pair }) {
  return (
    <View style={{ flex: 1 }}>
      <Text style={styles.statValue}>{value}</Text>
      <Bi t={label} style={styles.coverText} />
    </View>
  );
}

function Streak({ value, label }: { value: number; label: Pair }) {
  return (
    <View style={{ flex: 1 }}>
      <Text style={[styles.streakValue, !value && { color: theme.muted }]}>{value}</Text>
      <Bi t={label} style={styles.streakLabel} />
    </View>
  );
}

const styles = StyleSheet.create({
  // One green panel, like the cover of a passport
  cover: { backgroundColor: theme.green, borderRadius: 14, padding: 16 },
  coverTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: 12 },
  coverText: { color: theme.onGreen, fontSize: 13 },
  rankName: { fontSize: 24, fontWeight: '700', color: 'white' },
  rankXp: { fontSize: 15, fontWeight: '700', color: 'white', fontVariant: ['tabular-nums'] },
  xpBar: { height: 6, backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 3, marginTop: 12, marginBottom: 8, overflow: 'hidden' },
  xpFill: { height: 6, backgroundColor: theme.gold },
  stats: { flexDirection: 'row', gap: 10 },
  statsRule: { marginTop: 14, paddingTop: 12, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.2)' },
  statValue: { color: 'white', fontSize: 24, fontWeight: '700' },
  streaks: { flexDirection: 'row', gap: 10, paddingHorizontal: 16, paddingTop: 14 },
  streakValue: { fontSize: 18, fontWeight: '700', color: theme.text },
  streakLabel: { color: theme.muted, fontSize: 13 },
  ramadanButton: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 18, backgroundColor: theme.night, borderRadius: 14, padding: 14 },
  ramadanText: { color: 'white', fontWeight: '700', fontSize: 16 },
  ramadanSub: { color: '#B9C4D6', marginTop: 2 },
  section: { fontSize: 18, fontWeight: '700', color: theme.text, marginTop: 28, marginBottom: 12 },
  sectionRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  link: { color: theme.green, fontWeight: '700' },
  showAll: { minHeight: 44, justifyContent: 'center' },
  places: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  place: { fontSize: 13, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8, color: theme.muted, backgroundColor: 'transparent', borderWidth: 1, borderColor: theme.border, overflow: 'hidden' },
  placeOn: { backgroundColor: theme.greenLight, borderColor: theme.greenLight, color: theme.green, fontWeight: '700' },
  badge: { width: 112, alignItems: 'center' },
  seal: { width: 72, height: 72, borderRadius: 36, borderWidth: 2, borderStyle: 'dashed', borderColor: theme.slot, alignItems: 'center', justifyContent: 'center' },
  sealOn: { backgroundColor: theme.gold, borderStyle: 'solid', borderColor: theme.gold },
  sealText: { color: theme.muted, fontWeight: '700', fontVariant: ['tabular-nums'] },
  badgeTitle: { fontWeight: '700', color: theme.text, marginTop: 8 },
  badgeHint: { fontSize: 12, color: theme.muted, marginTop: 2, lineHeight: 16 },
  blankRow: { flexDirection: 'row', gap: 10 },
  empty: { color: theme.muted, marginTop: 12, lineHeight: 20 },
  cta: { marginTop: 16, minHeight: 48, justifyContent: 'center', backgroundColor: theme.green, borderRadius: 12 },
  ctaText: { color: 'white', fontWeight: '700', fontSize: 16 },
  stampCard: { flex: 1 / 3, alignItems: 'center', marginBottom: 14 },
  stampName: { fontSize: 12, fontWeight: '700', color: theme.text, marginTop: 6, textAlign: 'center' },
  stampDate: { fontSize: 12, color: theme.muted, marginTop: 2 },
});
