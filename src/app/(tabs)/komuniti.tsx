import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';

import { Tap } from '@/components/Tap';
import { PostCard } from '@/components/PostCard';
import { useAuth } from '@/lib/auth';
import { fetchFeed, fetchLeaderboard, fetchMyReactions } from '@/lib/cloud';
import type { LeaderboardMetric, LeaderRow, Post } from '@/lib/cloud';
import { Bi, fmt, T, tr } from '@/lib/i18n';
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
        <Tap style={styles.cta} onPress={() => router.push('/login')}>
          <Bi t={T.signIn} center style={styles.ctaText} />
        </Tap>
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
              <Tap key={s} style={[styles.seg, scope === s && styles.segOn]} accessibilityState={{ selected: scope === s }} onPress={() => setScope(s)}>
                <Bi t={s === 'all' ? T.all : T.following} center style={[styles.segText, scope === s && { color: 'white' }]} />
              </Tap>
            ))}
          </View>
        </View>
      }
      ListEmptyComponent={
        loading ? <ActivityIndicator style={{ marginTop: 40 }} color={theme.green} /> :
        <Empty
          title={error ? T.community : scope === 'following' ? T.noFollowing : T.noPosts}
          text={error ?? (scope === 'following' ? T.noFollowingMsg : T.noPostsMsg)}
        >
          {error && <Tap style={styles.cta} onPress={() => load()}><Bi t={T.tryAgain} center style={styles.ctaText} /></Tap>}
        </Empty>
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
  const [failed, setFailed] = useState(false);
  const [tries, setTries] = useState(0);
  const [all, setAll] = useState(false);

  useEffect(() => {
    let alive = true;
    setBusy(true);
    setFailed(false);
    fetchLeaderboard(metric)
      .then((r) => { if (alive) setRows(r); })
      .catch(() => { if (alive) { setRows([]); setFailed(true); } })
      .finally(() => { if (alive) setBusy(false); });
    return () => { alive = false; };
  }, [metric, tries]);

  const valueOf = (r: LeaderRow) =>
    metric === 'streak' ? r.longest_streak : metric === 'countries' ? r.countries_count : r.masjid_count;

  // The top three, plus you: the photos below are what people came for.
  const ten = rows.slice(0, 10);
  const top = all ? ten : ten.filter((r, i) => i < 3 || (!!meUsername && r.username === meUsername));

  return (
    <View style={styles.lb}>
      <Bi t={T.leaderboard} style={styles.lbTitle} />
      <View style={styles.lbTabs}>
        {LB_TABS.map((t) => (
          <Tap key={t.id} style={[styles.lbTab, metric === t.id && styles.lbTabOn]} accessibilityState={{ selected: metric === t.id }} hitSlop={6} onPress={() => setMetric(t.id)}>
            <Bi t={t.label} center style={[styles.lbTabText, metric === t.id && styles.lbTabTextOn]} />
          </Tap>
        ))}
      </View>
      {busy && rows.length === 0 ? (
        <ActivityIndicator style={{ marginVertical: 16 }} color={theme.green} />
      ) : failed ? (
        <Tap style={styles.lbMore} onPress={() => setTries((n) => n + 1)}>
          <Bi t={T.loadError} style={{ color: theme.text }} />
          <Bi t={T.tryAgain} style={styles.lbMoreText} />
        </Tap>
      ) : rows.length === 0 ? (
        <Bi t={T.lbEmpty} center style={styles.lbEmpty} />
      ) : (
        top.map((r) => {
          const i = rows.indexOf(r);
          const me = meUsername && r.username === meUsername;
          return (
            <View key={r.username} style={[styles.lbRow, me && styles.lbRowMe]}>
              <Text style={styles.lbPos}>{i + 1}</Text>
              <Text style={[styles.lbName, me && { fontWeight: '700', color: theme.green }]} numberOfLines={1}>
                {r.display_name || `@${r.username}`}{me ? ` (${tr(T.lbYou).toLowerCase()})` : ''}
              </Text>
              <Text style={styles.lbValue}>{valueOf(r)}</Text>
            </View>
          );
        })
      )}
      {rows.length > 3 && (
        <Tap style={styles.lbMore} onPress={() => setAll((x) => !x)}>
          <Bi t={all ? T.showLess : fmt(T.showAll, { n: Math.min(rows.length, 10) })} style={styles.lbMoreText} />
        </Tap>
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
  lb: { paddingHorizontal: 16, paddingTop: 8 },
  lbTitle: { fontSize: 18, fontWeight: '700', color: theme.text, marginBottom: 10 },
  lbTabs: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 18, marginBottom: 8 },
  lbTab: { paddingVertical: 6, borderBottomWidth: 2, borderBottomColor: 'transparent' },
  lbTabOn: { borderBottomColor: theme.green },
  lbTabText: { color: theme.muted, fontSize: 14 },
  lbTabTextOn: { color: theme.green, fontWeight: '700' },
  lbMore: { minHeight: 44, justifyContent: 'center' },
  lbMoreText: { color: theme.green, fontWeight: '700' },
  lbEmpty: { color: theme.muted, textAlign: 'center', marginVertical: 14, lineHeight: 18 },
  lbRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, borderTopWidth: 1, borderTopColor: theme.border },
  lbRowMe: { backgroundColor: theme.greenLight, marginHorizontal: -16, paddingHorizontal: 16 },
  lbPos: { width: 26, fontWeight: '700', color: theme.goldText, fontSize: 14, fontVariant: ['tabular-nums'] },
  lbName: { flex: 1, color: theme.text, fontSize: 14 },
  lbValue: { fontWeight: '700', color: theme.text, fontSize: 15 },
  toggle: { flexDirection: 'row', margin: 16, backgroundColor: theme.greenLight, borderRadius: 12, padding: 4 },
  seg: { flex: 1, paddingVertical: 9, borderRadius: 9, alignItems: 'center' },
  segOn: { backgroundColor: theme.green },
  segText: { fontWeight: '700', color: theme.green },
  empty: { alignItems: 'center', padding: 32, backgroundColor: theme.bg, flexGrow: 1 },
  emptyTitle: { fontSize: 18, fontWeight: '700', color: theme.text, textAlign: 'center' },
  emptyText: { color: theme.muted, textAlign: 'center', marginTop: 6, lineHeight: 20 },
  cta: { marginTop: 18, minHeight: 48, justifyContent: 'center', backgroundColor: theme.green, borderRadius: 12, paddingHorizontal: 24 },
  ctaText: { color: 'white', fontWeight: '700' },
});
