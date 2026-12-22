import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Image, StyleSheet, Text, View } from 'react-native';

import { Tap } from '@/components/Tap';
import { useAuth } from '@/lib/auth';
import { blockUser, fetchProfile, fetchUserPosts, isFollowing, photoUrl, setFollowing } from '@/lib/cloud';
import type { Post } from '@/lib/cloud';
import { Bi, fmt, line, lines, T, tagPair, useLang } from '@/lib/i18n';
import type { Pair } from '@/lib/i18n';
import { ask } from '@/lib/dialog';
import { theme } from '@/lib/store';

// Another jemaah's public wall.
export default function UserScreen() {
  useLang(); // redraw placeholders and alerts when the language changes
  const { id } = useLocalSearchParams<{ id: string }>();
  const { session } = useAuth();
  const me = session?.user.id;

  const [info, setInfo] = useState<Awaited<ReturnType<typeof fetchProfile>> | null>(null);
  const [posts, setPosts] = useState<Post[]>([]);
  const [following, setFollow] = useState(false);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [tries, setTries] = useState(0);

  useEffect(() => {
    if (!me) return;
    (async () => {
      setLoading(true);
      setFailed(false);
      try {
        const [p, list, f] = await Promise.all([fetchProfile(id), fetchUserPosts(id), isFollowing(me, id)]);
        setInfo(p); setPosts(list); setFollow(f);
      } catch {
        setFailed(true);
      } finally {
        setLoading(false);
      }
    })();
  }, [id, me, tries]);

  const toggleFollow = async () => {
    const next = !following;
    const show = (on: boolean) => {
      setFollow(on);
      setInfo((i) => (i ? { ...i, followers: i.followers + (on ? 1 : -1) } : i));
    };
    show(next); // update straight away, undo if it fails
    try { await setFollowing(me!, id, next); } catch { show(!next); }
  };

  const block = () => {
    const who = info?.profile?.username ? `@${info.profile.username}` : null;
    const q = line([fmt(T.blockQ, { u: who ?? T.thisUser[0] })[0], fmt(T.blockQ, { u: who ?? T.thisUser[1] })[1]]);
    ask(q, lines(T.blockMsg), [
      { text: line(T.cancel), style: 'cancel' },
      { text: line(T.block), style: 'destructive', onPress: async () => {
        try { await blockUser(me!, id); router.back(); } catch { ask(line(T.blockFail), lines(T.checkInternet)); }
      } },
    ]);
  };

  if (!me) return <Bi t={T.signInToSee} center style={styles.center} />;
  if (loading) return <ActivityIndicator style={{ marginTop: 60 }} color={theme.green} />;
  if (failed) {
    return (
      <View style={{ alignItems: 'center' }}>
        <Bi t={T.loadError} center style={styles.center} />
        <Tap style={[styles.follow, { flex: 0, paddingHorizontal: 24 }]} onPress={() => setTries((n) => n + 1)}><Bi t={T.tryAgain} center style={styles.followText} /></Tap>
      </View>
    );
  }
  if (!info?.profile) return <Bi t={T.userNotFound} center style={styles.center} />;

  const name = info.profile.display_name || info.profile.username;
  const masjids = new Set(posts.map((p) => p.masjid_id)).size;
  const isMe = id === me;

  return (
    <FlatList
      style={{ backgroundColor: theme.bg }}
      data={posts}
      keyExtractor={(p) => p.id}
      numColumns={3}
      columnWrapperStyle={{ gap: 2 }}
      contentContainerStyle={{ gap: 2, paddingBottom: 40 }}
      ListHeaderComponent={
        <View style={styles.header}>
          <Stack.Screen options={{ title: `@${info.profile.username}` }} />
          <View style={styles.avatar}><Text style={styles.avatarText}>{name.charAt(0).toUpperCase()}</Text></View>
          <Text style={styles.name}>{name}</Text>
          <Text style={styles.handle}>@{info.profile.username}</Text>
          <View style={styles.stats}>
            <Stat value={posts.length} label={T.photos} />
            <Stat value={masjids} label={T.masjids} />
            <Stat value={info.followers} label={T.followers} />
            <Stat value={info.following} label={T.following} />
          </View>
          {!isMe && (
            <View style={styles.row}>
              <Tap style={[styles.follow, following && styles.followOn]} onPress={toggleFollow}>
                <Bi t={following ? T.following : T.follow} center style={[styles.followText, following && { color: theme.green }]} />
              </Tap>
              <Tap style={styles.more} onPress={block} accessibilityLabel={line(T.block)}>
                <Bi t={T.block} center style={styles.moreText} />
              </Tap>
            </View>
          )}
        </View>
      }
      ListEmptyComponent={<Bi t={T.noPhotosYet} center style={styles.center} />}
      renderItem={({ item }) => (
        <Tap style={styles.tile} accessibilityLabel={line(fmt(T.photoOf, { m: item.masjid_name }))} onPress={() => router.push({ pathname: '/post/[id]', params: { id: item.id } })}>
          <Image alt="" source={{ uri: photoUrl(item.photo_path) }} style={styles.tileImage} />
        </Tap>
      )}
    />
  );
}

function Stat({ value, label }: { value: number; label: Pair }) {
  return (
    <View style={{ alignItems: 'center', flex: 1 }}>
      <Text style={styles.statValue}>{value}</Text>
      <Bi t={label} center style={styles.statLabel} />
    </View>
  );
}

const styles = StyleSheet.create({
  center: { textAlign: 'center', color: theme.muted, marginTop: 40, padding: 20 },
  header: { alignItems: 'center', padding: 20 },
  avatar: { width: 76, height: 76, borderRadius: 38, backgroundColor: theme.green, alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: theme.gold },
  avatarText: { color: 'white', fontSize: 32, fontWeight: '700' },
  name: { fontSize: 20, fontWeight: '700', color: theme.text, marginTop: 10 },
  handle: { color: theme.muted },
  stats: { flexDirection: 'row', alignSelf: 'stretch', marginTop: 16 },
  statValue: { fontSize: 18, fontWeight: '700', color: theme.text },
  statLabel: { color: theme.muted, fontSize: 12 },
  row: { flexDirection: 'row', gap: 8, alignSelf: 'stretch', marginTop: 16 },
  follow: { flex: 1, backgroundColor: theme.green, borderRadius: 12, minHeight: 44, justifyContent: 'center', alignItems: 'center' },
  followOn: { backgroundColor: theme.greenLight },
  followText: { color: 'white', fontWeight: '700' },
  more: { borderWidth: 1, borderColor: theme.border, borderRadius: 12, paddingHorizontal: 16, justifyContent: 'center' },
  moreText: { color: theme.danger, fontWeight: '700' },
  tile: { flex: 1 / 3, aspectRatio: 1 },
  tileImage: { width: '100%', height: '100%', backgroundColor: theme.greenLight },
});
