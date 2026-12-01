import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { VisitRecord } from '@/components/VisitRecord';
import { useAuth } from '@/lib/auth';
import { fetchMasjidPosts, photoUrl } from '@/lib/cloud';
import type { Post } from '@/lib/cloud';
import { distanceKm } from '@/lib/masjids';
import { Bi, fmt, line, lines, T, tagPair } from '@/lib/i18n';
import { theme, useStore } from '@/lib/store';

// One masjid: your visits, notes and photos there.
export default function MasjidScreen() {
  const { id, name: passedName } = useLocalSearchParams<{ id: string; name?: string }>();
  const { masjids, visits, tagsFor, location } = useStore();

  const masjid = masjids.find((m) => m.id === id);
  const mine = visits.filter((v) => v.masjidId === id);
  const name = masjid?.name ?? mine[0]?.masjidName ?? passedName ?? 'Masjid';
  const tags = tagsFor(id);
  const { session } = useAuth();
  const [community, setCommunity] = useState<Post[]>([]);
  useEffect(() => {
    if (session) fetchMasjidPosts(id).then(setCommunity).catch(() => setCommunity([]));
  }, [id, session]);

  return (
    <ScrollView style={{ backgroundColor: theme.bg }} contentContainerStyle={{ padding: 20, paddingBottom: 48 }}>
      <Stack.Screen options={{ title: '' }} />
      <Text style={styles.title}>{name}</Text>
      <Text style={styles.meta}>
        {masjid?.kind === 'surau' ? 'Surau' : 'Masjid'}
        {masjid && location ? ` · ${distanceKm(location, masjid).toFixed(1)} km` : ''}
      </Text>
      <Bi t={mine.length ? fmt(T.visitedTimes, { n: mine.length }) : T.notVisited} style={styles.meta} />

      {tags.length > 0 && (
        <View style={styles.tags}>
          {tags.map((t) => (
            <View key={t} style={styles.tagBox}><Bi t={tagPair(t)} style={styles.tag} msStyle={{ fontSize: 10 }} /></View>
          ))}
        </View>
      )}

      {masjid && (
        <Pressable
          style={styles.button}
          onPress={() =>
            router.push({
              pathname: '/checkin/[id]',
              params: { id: masjid.id, name: masjid.name, lat: String(masjid.latitude), lon: String(masjid.longitude) },
            })
          }
        >
          <Bi t={mine.length ? T.checkInAgain : T.checkIn} center style={styles.buttonText} />
        </Pressable>
      )}

      <VisitRecord masjidId={id} name={name} visits={mine} />

      {community.length > 0 && (
        <>
          <Bi t={fmt(T.communityPhotos, { n: community.length })} style={styles.section} />
          <View style={styles.grid}>
            {community.map((p) => (
              <Pressable key={p.id} style={styles.cell} onPress={() => router.push({ pathname: '/post/[id]', params: { id: p.id } })}>
                <Image source={{ uri: photoUrl(p.photo_path) }} style={styles.cellImage} />
              </Pressable>
            ))}
          </View>
        </>
      )}

      <Bi t={T.myVisits} style={styles.section} />
      {mine.length === 0 && <Bi t={T.visitsEmpty} style={styles.empty} />}
      {mine.map((v) => (
        <View key={v.id} style={styles.visit}>
          {v.photoUri && <Image source={{ uri: v.photoUri }} style={styles.photo} />}
          <View style={{ flex: 1 }}>
            <Text style={styles.vTitle}>{v.prayer}</Text>
            <Text style={styles.vDate}>
              {new Date(v.createdAt).toLocaleString('en-MY', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' })}
            </Text>
            {!!v.note && <Text style={styles.vNote}>{v.note}</Text>}
          </View>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 24, fontWeight: '800', color: theme.text },
  meta: { color: theme.muted, marginTop: 4 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 12 },
  tagBox: { backgroundColor: theme.greenLight, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
  tag: { color: theme.green, fontSize: 12, fontWeight: '600' },
  button: { marginTop: 18, backgroundColor: theme.green, borderRadius: 14, paddingVertical: 14, alignItems: 'center' },
  buttonText: { color: 'white', fontWeight: '800', fontSize: 16 },
  section: { fontSize: 18, fontWeight: '800', color: theme.text, marginTop: 28, marginBottom: 10 },
  empty: { color: theme.muted },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 4 },
  cell: { width: '32.5%', aspectRatio: 1 },
  cellImage: { width: '100%', height: '100%', borderRadius: 6, backgroundColor: theme.greenLight },
  visit: { flexDirection: 'row', gap: 12, backgroundColor: theme.card, borderRadius: 14, padding: 12, marginBottom: 10, borderWidth: 1, borderColor: theme.border },
  photo: { width: 64, height: 64, borderRadius: 10 },
  vTitle: { fontWeight: '800', color: theme.text },
  vDate: { color: theme.muted, fontSize: 13, marginTop: 2 },
  vNote: { color: theme.text, marginTop: 6, lineHeight: 20 },
});
