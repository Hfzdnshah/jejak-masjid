import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { MasjidMap } from '@/components/MasjidMap';
import type { LatLng } from '@/components/MasjidMap';
import { NearbyRadar } from '@/components/NearbyRadar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Bi, fmt, line, T, tagPair, useLang } from '@/lib/i18n';
import type { Pair } from '@/lib/i18n';
import { distanceKm } from '@/lib/masjids';
import { formatTime, getNextPrayer, getTodayTimes } from '@/lib/prayer';
import { theme, useStore } from '@/lib/store';
import { statsFromVisits } from '@/lib/xp';
import { streaksFromVisits } from '@/lib/streaks';
import type { Masjid } from '@/lib/types';

type Filter = 'all' | 'new' | 'masjid' | 'surau';
const FILTERS: { id: Filter; label: Pair }[] = [
  { id: 'all', label: T.all },
  { id: 'new', label: T.notCollected },
  { id: 'masjid', label: ['Masjids', 'Masjid'] },
  { id: 'surau', label: ['Suraus', 'Surau'] },
];

const KL_REGION = {
  latitude: 3.139,
  longitude: 101.6869,
  latitudeDelta: 0.08,
  longitudeDelta: 0.08,
};

export default function MapScreen() {
  useLang(); // redraw placeholders and alerts when the language changes
  const insets = useSafeAreaInsets();
  const { location, countryCode, masjids, visits, loadingMasjids, error, refreshMasjids, isVisited, tagsFor } =
    useStore();
  const stats = useMemo(() => statsFromVisits(visits), [visits]);
  const streaks = useMemo(() => streaksFromVisits(visits), [visits]);
  const [selected, setSelected] = useState<Masjid | null>(null);
  const [region, setRegion] = useState<LatLng>(KL_REGION);
  const [now, setNow] = useState(new Date());
  const [showTimes, setShowTimes] = useState(false);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');

  // Refresh the prayer banner every minute.
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(t);
  }, []);

  const center = location ?? KL_REGION;
  const nextPrayer = useMemo(
    () => getNextPrayer(center.latitude, center.longitude, now, countryCode),
    [center.latitude, center.longitude, now, countryCode],
  );

  const today = useMemo(
    () => getTodayTimes(center.latitude, center.longitude, now, countryCode),
    [center.latitude, center.longitude, now, countryCode],
  );

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return masjids.filter((m) => {
      if (q && !m.name.toLowerCase().includes(q)) return false;
      if (filter === 'new') return !isVisited(m.id);
      if (filter === 'masjid' || filter === 'surau') return m.kind === filter;
      return true;
    });
  }, [masjids, query, filter, isVisited]);

  const openDirections = (m: Masjid) => {
    const label = encodeURIComponent(m.name);
    const url =
      Platform.OS === 'ios'
        ? `http://maps.apple.com/?daddr=${m.latitude},${m.longitude}&q=${label}`
        : Platform.OS === 'web'
          ? `https://www.google.com/maps/dir/?api=1&destination=${m.latitude},${m.longitude}`
          : `geo:0,0?q=${m.latitude},${m.longitude}(${label})`;
    Linking.openURL(url);
  };

  return (
    <View style={styles.container}>
      <MasjidMap
        initialCenter={location ?? KL_REGION}
        user={location}
        masjids={shown}
        isVisited={isVisited}
        onSelect={setSelected}
        onMoveEnd={setRegion}
        onLongPress={({ latitude, longitude }) =>
          router.push({ pathname: '/add-masjid', params: { lat: String(latitude), lon: String(longitude) } })
        }
      />

      <View style={[styles.overlay, { top: insets.top + 8 }]} pointerEvents="box-none">
        {/* Next prayer; tap to see all of today's times */}
        <Pressable style={styles.banner} onPress={() => setShowTimes((x) => !x)}>
          <View style={styles.row}>
            <View>
              <Bi t={T.next} style={styles.bannerLabel} msStyle={{ marginBottom: 2 }} />
              <Text style={styles.bannerPrayer}>
                {nextPrayer.name} · {formatTime(nextPrayer.time)}
              </Text>
            </View>
            <Bi t={showTimes ? T.close : T.todayTimes} style={[styles.bannerLabel, { textAlign: 'right' }]} />
          </View>
          {showTimes && (
            <View style={styles.times}>
              {today.map((t) => (
                <View key={t.key} style={styles.timeRow}>
                  <Text style={[styles.timeName, t.name === nextPrayer.name && styles.timeNext]}>{t.name}</Text>
                  <Text style={[styles.timeName, t.name === nextPrayer.name && styles.timeNext]}>{formatTime(t.time)}</Text>
                </View>
              ))}
            </View>
          )}
        </Pressable>

        {visits.length > 0 && (
          <View style={[styles.row, { justifyContent: 'flex-start', gap: 8, marginTop: 8 }]}>
            <View style={styles.gamePill}>
              <Bi t={fmt(T.levelN, { n: stats.level })} style={styles.gamePillText} />
              <Text style={styles.gamePillDot}>·</Text>
              <Bi t={stats.rank.name} style={styles.gamePillSub} />
            </View>
            {streaks.daily > 0 && (
              <View style={styles.gamePill}>
                <Bi t={fmt(T.streakDays, { n: streaks.daily })} style={styles.gamePillText} />
              </View>
            )}
          </View>
        )}

        <View style={[styles.row, { gap: 8, marginTop: 8 }]}>
          <TextInput
            style={styles.search}
            placeholder={line(T.searchMasjid)}
            placeholderTextColor={theme.muted}
            value={query}
            onChangeText={setQuery}
            clearButtonMode="while-editing"
            returnKeyType="search"
          />
          <Pressable style={styles.qibla} onPress={() => router.push('/qibla')}>
            <Bi t={['🧭 Qibla', 'Kiblat']} style={styles.qiblaText} center />
          </Pressable>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6, paddingVertical: 8 }}>
          {FILTERS.map((f) => (
            <Pressable key={f.id} onPress={() => setFilter(f.id)} style={[styles.filter, filter === f.id && styles.filterOn]}>
              <Bi t={f.label} center style={[styles.filterText, filter === f.id && { color: 'white' }]} msStyle={{ fontSize: 10 }} />
            </Pressable>
          ))}
          <Pressable
            style={styles.filter}
            onPress={() => refreshMasjids({ latitude: region.latitude, longitude: region.longitude })}
          >
            {loadingMasjids ? (
              <ActivityIndicator color={theme.green} size="small" />
            ) : (
              <Bi t={['↻ ' + T.searchHere[0], T.searchHere[1]]} center style={[styles.filterText, { color: theme.green }]} msStyle={{ fontSize: 10 }} />
            )}
          </Pressable>
        </ScrollView>

        <NearbyRadar
          user={location}
          masjids={masjids}
          isVisited={isVisited}
          onPick={(m) => setSelected(m)}
          style={{ marginTop: 2 }}
        />
      </View>

      {!selected && !error && (
        <View style={[styles.hint, { bottom: 16 }]} pointerEvents="none">
          <Bi t={T.missingHint} center style={styles.hintText} />
        </View>
      )}

      {error && !selected && (
        <View style={[styles.card, { bottom: 16 }]}>
          <Bi t={T.loadFailed} style={styles.muted} />
        </View>
      )}

      {selected && (
        <View style={[styles.card, { bottom: 16 }]}>
          <View style={styles.row}>
            <Pressable style={{ flex: 1 }} onPress={() => router.push({ pathname: '/masjid/[id]', params: { id: selected.id } })}>
              <Text style={styles.name} numberOfLines={2}>
                {selected.name} ›
              </Text>
            </Pressable>
            {isVisited(selected.id) && <Bi t={['✓ ' + T.collected[0], T.collected[1]]} style={styles.stamp} />}
          </View>
          <Text style={styles.muted}>
            {selected.kind === 'surau' ? 'Surau' : 'Masjid'}
            {location ? ` · ${distanceKm(location, selected).toFixed(1)} km` : ''}
          </Text>

          {tagsFor(selected.id).length > 0 && (
            <View style={styles.tags}>
              {tagsFor(selected.id).map((t) => (
                <View key={t} style={styles.tagBox}>
                  <Bi t={tagPair(t)} style={styles.tag} msStyle={{ fontSize: 10 }} />
                </View>
              ))}
            </View>
          )}

          <View style={[styles.row, { marginTop: 12, gap: 8 }]}>
            <Pressable style={[styles.button, styles.buttonGhost]} onPress={() => openDirections(selected)}>
              <Bi t={T.navigate} center style={[styles.buttonText, { color: theme.green }]} />
            </Pressable>
            <Pressable
              style={styles.button}
              onPress={() =>
                router.push({
                  pathname: '/checkin/[id]',
                  params: {
                    id: selected.id,
                    name: selected.name,
                    lat: String(selected.latitude),
                    lon: String(selected.longitude),
                  },
                })
              }
            >
              <Bi t={T.checkIn} center style={styles.buttonText} />
            </Pressable>
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  overlay: { position: 'absolute', left: 16, right: 16 },
  banner: { backgroundColor: theme.green, borderRadius: 14, paddingVertical: 10, paddingHorizontal: 16 },
  bannerLabel: { color: '#CFE6DB', fontSize: 12 },
  bannerPrayer: { color: 'white', fontSize: 18, fontWeight: '700' },
  times: { marginTop: 10, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.2)', paddingTop: 6 },
  timeRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 3 },
  timeName: { color: '#CFE6DB', fontSize: 15 },
  timeNext: { color: theme.gold, fontWeight: '800' },
  search: {
    flex: 1, backgroundColor: theme.card, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10,
    fontSize: 16, color: theme.text, shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 6, elevation: 3,
  },
  qibla: { backgroundColor: theme.card, borderRadius: 12, paddingHorizontal: 12, justifyContent: 'center',
    shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 6, elevation: 3 },
  qiblaText: { color: theme.green, fontWeight: '700' },
  filter: { backgroundColor: theme.card, borderRadius: 16, paddingHorizontal: 12, paddingVertical: 7, minHeight: 32, justifyContent: 'center',
    shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 4, elevation: 2 },
  filterOn: { backgroundColor: theme.green },
  filterText: { color: theme.text, fontSize: 13, fontWeight: '600' },
  gamePill: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: theme.gold, borderRadius: 16, paddingHorizontal: 12, paddingVertical: 6,
    shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 4, elevation: 2,
  },
  gamePillText: { color: 'white', fontWeight: '800', fontSize: 13 },
  gamePillDot: { color: 'rgba(255,255,255,0.7)', fontWeight: '800' },
  gamePillSub: { color: 'white', fontWeight: '600', fontSize: 13 },
  card: {
    position: 'absolute',
    left: 16,
    right: 16,
    backgroundColor: theme.card,
    borderRadius: 16,
    padding: 16,
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 4,
  },
  hint: {
    position: 'absolute', alignSelf: 'center', left: 24, right: 24,
    backgroundColor: 'rgba(255,255,255,0.94)', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 12,
  },
  hintText: { color: theme.muted, fontSize: 12 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  name: { fontSize: 17, fontWeight: '700', color: theme.text, flex: 1, marginRight: 8 },
  stamp: { color: theme.gold, fontWeight: '700' },
  muted: { color: theme.muted, marginTop: 4 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 10 },
  tagBox: { backgroundColor: theme.greenLight, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
  tag: { color: theme.green, fontSize: 12, fontWeight: '600' },
  button: {
    flex: 1,
    backgroundColor: theme.green,
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  buttonGhost: { backgroundColor: theme.greenLight },
  buttonText: { color: 'white', fontWeight: '700' },
});
