import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';

import { PostCard } from '@/components/PostCard';
import { useAuth } from '@/lib/auth';
import { fetchFeed, fetchLeaderboard, fetchMyReactions } from '@/lib/cloud';
import type { LeaderboardMetric, LeaderRow, Post } from '@/lib/cloud';
import { Bi, T, tr } from '@/lib/i18n';
import type { Pair } from '@/lib/i18n';
import { openPostMenu } from '@/lib/postActions';
import { theme } from '@/lib/store';
import { cloudEnabled } from '@/lib/supabase';

// Community feed: photos from every jemaah, or only people you follow.
export default function KomunitiScreen() {
  const { session, profile } = useAuth();
  const [scope, setScope] = useState<'all' | 'following'>('all');
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Pair | null>(null);
  const [end, setEnd] = useState(false);
  const [reacted, setReacted] = useState<Set<string>>(new Set());
  const me = session?.user.id;

  const load = useCallback(async (more = false) => {
    if (!me) return;
    setLoading(true);
    setError(null);
    try {
      const before = more ? posts[posts.length - 1]?.created_at : undefined;
      const page = await fetchFeed(scope, me, before);
      setPosts((prev) => (more ? [...prev, ...page] : page));
      const mine = await fetchMyReactions(me, page.map((p) => p.id));
      setReacted((prev) => (more ? new Set([...prev, ...mine]) : mine));
      setEnd(page.length < 30);
    } catch {
      setError(T.loadError);
    } finally {
      setLoading(false);
    }
  }, [me, scope, posts]);

  // Reload when the tab opens or the scope changes.
  useFocusEffect(useCallback(() => { load(); }, [me, scope])); // eslint-disable-line react-hooks/exhaustive-deps

  if (!cloudEnabled) {
    return <Empty title={T.notConnected} text={T.notConnectedMsg} />;
  }
  if (!session || !profile) {
    return (
      <Empty title={T.seeOthers} text={T.seeOthersMsg}>
        <Pressable style={styles.cta} onPress={() => router.push('/login')}>
          <Bi t={T.signIn} center style={styles.ctaText} />
        </Pressable>
      </Empty>
    );
  }

  return (
    <FlatList
      style={{ backgroundColor: theme.bg }}
      data={posts}
      keyExtractor={(p) => p.id}
      renderItem={({ item }) => (
        <PostCard
          post={item}
          me={me}
          reacted={reacted.has(item.id)}
          onMenu={() =>
            openPostMenu(item, me!, (what) =>
              setPosts((ps) => ps.filter((p) => (what === 'user' ? p.user_id !== item.user_id : p.id !== item.id))),
            )
          }
        />
      )}
      ListHeaderComponent={
        <View>
          <Leaderboard meUsername={profile.username} />
          <View style={styles.toggle}>
            {(['all', 'following'] as const).map((s) => (
              <Pressable key={s} style={[styles.seg, scope === s && styles.segOn]} onPress={() => setScope(s)}>
                <Bi t={s === 'all' ? T.all : T.following} center style={[styles.segText, scope === s && { color: 'white' }]} />
              </Pressable>
            ))}
          </View>
        </View>
      }
      ListEmptyComponent={
        loading ? <ActivityIndicator style={{ marginTop: 40 }} color={theme.green} /> :
        <Empty
          title={error ? T.error : scope === 'following' ? T.noFollowing : T.noPosts}
          text={error ?? (scope === 'following' ? T.noFollowingMsg : T.noPostsMsg)}
        />
      }
      refreshControl={<RefreshControl refreshing={loading && posts.length > 0} onRefresh={() => load()} tintColor={theme.green} />}
      onEndReached={() => { if (!loading && !end && posts.length) load(true); }}
      onEndReachedThreshold={0.5}
    />
  );
}

const LB_TABS: { id: LeaderboardMetric; label: Pair }[] = [
  { id: 'masjids', label: T.lbMasjids },
  { id: 'streak', label: T.lbStreak },
  { id: 'countries', label: T.lbCountries },
];

// Friendly leaderboard: most masjids, longest streak, countries. No battles —
// just a respectful race to visit more of Allah's houses.
function Leaderboard({ meUsername }: { meUsername?: string }) {
  const [metric, setMetric] = useState<LeaderboardMetric>('masjids');
  const [rows, setRows] = useState<LeaderRow[]>([]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let alive = true;
    setBusy(true);
    fetchLeaderboard(metric)
      .then((r) => { if (alive) setRows(r); })
      .catch(() => { if (alive) setRows([]); })
      .finally(() => { if (alive) setBusy(false); });
    return () => { alive = false; };
  }, [metric]);

  const valueOf = (r: LeaderRow) =>
    metric === 'streak' ? r.longest_streak : metric === 'countries' ? r.countries_count : r.masjid_count;

  return (
    <View style={styles.lb}>
      <Bi t={T.leaderboard} style={styles.lbTitle} />
      <View style={styles.lbTabs}>
        {LB_TABS.map((t) => (
          <Pressable key={t.id} style={[styles.lbTab, metric === t.id && styles.lbTabOn]} onPress={() => setMetric(t.id)}>
            <Bi t={t.label} center style={[styles.lbTabText, metric === t.id && { color: 'white' }]} />
          </Pressable>
        ))}
      </View>
      {busy && rows.length === 0 ? (
        <ActivityIndicator style={{ marginVertical: 16 }} color={theme.green} />
      ) : rows.length === 0 ? (
        <Bi t={T.lbEmpty} center style={styles.lbEmpty} />
      ) : (
        rows.slice(0, 10).map((r, i) => {
          const me = meUsername && r.username === meUsername;
          return (
            <View key={r.username} style={[styles.lbRow, me && styles.lbRowMe]}>
              <Text style={styles.lbPos}>{i + 1}</Text>
              <Text style={[styles.lbName, me && { fontWeight: '800', color: theme.green }]} numberOfLines={1}>
                {r.display_name || `@${r.username}`}{me ? ` · ${tr(T.lbYou)}` : ''}
              </Text>
              <Text style={styles.lbValue}>{valueOf(r)}</Text>
            </View>
          );
        })
      )}
    </View>
  );
}

function Empty({ title, text, children }: { title: Pair; text: Pair; children?: React.ReactNode }) {
  return (
    <View style={styles.empty}>
      <Bi t={title} center style={styles.emptyTitle} />
      <Bi t={text} center style={styles.emptyText} containerStyle={{ marginTop: 6 }} />
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  lb: { margin: 12, marginBottom: 0, backgroundColor: theme.card, borderRadius: 14, padding: 14, borderWidth: 1, borderColor: theme.border },
  lbTitle: { fontSize: 16, fontWeight: '800', color: theme.text, marginBottom: 10 },
  lbTabs: { flexDirection: 'row', gap: 6, marginBottom: 6 },
  lbTab: { flex: 1, paddingVertical: 7, borderRadius: 9, backgroundColor: theme.greenLight, alignItems: 'center' },
  lbTabOn: { backgroundColor: theme.green },
  lbTabText: { color: theme.green, fontWeight: '700', fontSize: 12 },
  lbEmpty: { color: theme.muted, textAlign: 'center', marginVertical: 14, lineHeight: 18 },
  lbRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, borderTopWidth: 1, borderTopColor: theme.border },
  lbRowMe: { backgroundColor: theme.greenLight, borderRadius: 8, marginTop: 2, paddingHorizontal: 6 },
  lbPos: { width: 26, fontWeight: '800', color: theme.gold, fontSize: 14 },
  lbName: { flex: 1, color: theme.text, fontSize: 14 },
  lbValue: { fontWeight: '800', color: theme.text, fontSize: 15 },
  toggle: { flexDirection: 'row', margin: 12, backgroundColor: theme.greenLight, borderRadius: 12, padding: 4 },
  seg: { flex: 1, paddingVertical: 9, borderRadius: 9, alignItems: 'center' },
  segOn: { backgroundColor: theme.green },
  segText: { fontWeight: '700', color: theme.green },
  empty: { alignItems: 'center', padding: 32, backgroundColor: theme.bg, flexGrow: 1 },
  emptyTitle: { fontSize: 18, fontWeight: '800', color: theme.text, textAlign: 'center' },
  emptyText: { color: theme.muted, textAlign: 'center', marginTop: 6, lineHeight: 20 },
  cta: { marginTop: 18, backgroundColor: theme.green, borderRadius: 12, paddingVertical: 12, paddingHorizontal: 24 },
  ctaText: { color: 'white', fontWeight: '800' },
});
