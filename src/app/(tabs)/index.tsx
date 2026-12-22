import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  Platform,
    ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Tap } from '@/components/Tap';
import { EmptyStamp } from '@/components/EmptyStamp';
import { Icon } from '@/components/Icon';
import { Stamp } from '@/components/Stamp';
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

  const lastHere = selected
    ? visits.filter((v) => v.masjidId === selected.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0]
    : undefined;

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
        <Tap style={styles.banner} accessibilityState={{ expanded: showTimes }} onPress={() => setShowTimes((x) => !x)}>
          <View style={styles.row}>
            <View>
              <Bi t={T.next} style={styles.bannerLabel} msStyle={{ marginBottom: 2 }} />
              <Text style={styles.bannerPrayer}>
                {nextPrayer.name} {formatTime(nextPrayer.time)}
              </Text>
            </View>
            <View style={styles.more}>
              <Bi t={showTimes ? T.close : T.todayTimes} style={styles.bannerLabel} />
              <Icon name={showTimes ? 'up' : 'down'} size={14} color={theme.onGreen} />
            </View>
          </View>
          {!location && <Bi t={T.klTimes} style={[styles.bannerLabel, { marginTop: 4 }]} />}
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
          {visits.length > 0 && (
            <View style={styles.progress}>
              <Bi t={[`${stats.rank.name[0]}, ${fmt(T.levelN, { n: stats.level })[0].toLowerCase()}`, `${stats.rank.name[1]}, ${fmt(T.levelN, { n: stats.level })[1].toLowerCase()}`]} style={styles.progressText} />
              {streaks.daily > 0 && <Bi t={fmt(T.streakDays, { n: streaks.daily })} style={styles.progressText} />}
            </View>
          )}
        </Tap>

        <View style={[styles.row, { gap: 8, marginTop: 8 }]}>
          <TextInput
            style={styles.search}
            placeholder={line(T.searchMasjid)}
            accessibilityLabel={line(T.searchMasjid)}
            placeholderTextColor={theme.muted}
            value={query}
            onChangeText={setQuery}
            clearButtonMode="while-editing"
            returnKeyType="search"
          />
          <Tap style={styles.qibla} onPress={() => router.push('/qibla')}>
            <Icon name="compass" color={theme.green} />
            <Bi t={T.qibla} style={styles.qiblaText} />
          </Tap>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6, paddingVertical: 8 }}>
          {FILTERS.map((f) => (
            <Tap key={f.id} onPress={() => setFilter(f.id)} accessibilityState={{ selected: filter === f.id }} hitSlop={{ top: 4, bottom: 4 }} style={[styles.filter, filter === f.id && styles.filterOn]}>
              <Bi t={f.label} center style={[styles.filterText, filter === f.id && { color: 'white' }]} msStyle={{ fontSize: 10 }} />
            </Tap>
          ))}
        </ScrollView>

        <NearbyRadar
          user={location}
          masjids={masjids}
          isVisited={isVisited}
          onPick={(m) => setSelected(m)}
        >
          <Tap
            style={[styles.filter, styles.searchHere]}
            hitSlop={{ top: 4, bottom: 4 }}
            disabled={loadingMasjids}
            onPress={() => refreshMasjids({ latitude: region.latitude, longitude: region.longitude })}
          >
            {loadingMasjids ? <ActivityIndicator color={theme.green} size="small" /> : <Icon name="refresh" size={16} color={theme.green} />}
            <Bi t={T.searchHere} style={[styles.filterText, { color: theme.green }]} />
          </Tap>
        </NearbyRadar>
      </View>

      {!selected && !error && (
        <View style={[styles.hint, { bottom: 16 }]} pointerEvents="none">
          <Bi t={shown.length === 0 && masjids.length > 0 && !loadingMasjids ? T.noMatch : T.missingHint} center style={styles.hintText} />
        </View>
      )}

      {error && !selected && (
        <View style={[styles.card, { bottom: 16 }]}>
          <Bi t={T.loadFailed} style={{ color: theme.text }} />
        </View>
      )}

      {selected && (
        <View style={[styles.card, { bottom: 16 }]}>
          <Tap style={styles.place} onPress={() => router.push({ pathname: '/masjid/[id]', params: { id: selected.id } })}>
            {/* Their own stamp once collected; an empty space until then */}
            {lastHere ? (
              <Stamp masjidId={selected.id} name={selected.name} prayer={lastHere.prayer} at={lastHere.createdAt} size={72} />
            ) : (
              <EmptyStamp size={72} />
            )}
            <View style={{ flex: 1 }}>
              <Text style={styles.name} numberOfLines={2}>{selected.name}</Text>
              <Text style={styles.muted}>
                {selected.kind === 'surau' ? 'Surau' : 'Masjid'}
                {location ? `, ${distanceKm(location, selected).toFixed(1)} km` : ''}
              </Text>
              <Bi t={lastHere ? T.collected : T.notCollected} style={lastHere ? styles.stamp : styles.muted} />
            </View>
            <Icon name="right" color={theme.muted} />
          </Tap>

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
            <Tap style={[styles.button, styles.buttonGhost]} onPress={() => openDirections(selected)}>
              <Bi t={T.navigate} center style={[styles.buttonText, { color: theme.green }]} />
            </Tap>
            <Tap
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
            </Tap>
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
  bannerLabel: { color: theme.onGreen, fontSize: 12 },
  bannerPrayer: { color: 'white', fontSize: 18, fontWeight: '700' },
  times: { marginTop: 10, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.2)', paddingTop: 6 },
  timeRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 3 },
  timeName: { color: theme.onGreen, fontSize: 15 },
  timeNext: { color: 'white', fontWeight: '700' },
  more: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  progress: { flexDirection: 'row', justifyContent: 'space-between', gap: 12, marginTop: 8, paddingTop: 7, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.2)' },
  progressText: { color: 'white', fontSize: 13 },
  search: {
    flex: 1, minWidth: 0, backgroundColor: theme.card, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10,
    fontSize: 16, color: theme.text, shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 6, elevation: 3,
  },
  qibla: { backgroundColor: theme.card, borderRadius: 12, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', alignSelf: 'stretch', gap: 6,
    shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 6, elevation: 3 },
  qiblaText: { color: theme.green, fontWeight: '700' },
  filter: { backgroundColor: theme.card, borderRadius: 16, paddingHorizontal: 12, paddingVertical: 7, minHeight: 36, justifyContent: 'center',
    shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 4, elevation: 2 },
  searchHere: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 36 },
  filterOn: { backgroundColor: theme.green },
  filterText: { color: theme.text, fontSize: 13, fontWeight: '600' },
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
    position: 'absolute', left: 16, right: 64, // clear of the zoom buttons
    backgroundColor: 'rgba(255,255,255,0.94)', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 12,
  },
  hintText: { color: theme.muted, fontSize: 13 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  place: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  name: { fontSize: 17, fontWeight: '700', color: theme.text },
  stamp: { color: theme.goldText, fontWeight: '700', marginTop: 2 },
  muted: { color: theme.muted, marginTop: 2 },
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
