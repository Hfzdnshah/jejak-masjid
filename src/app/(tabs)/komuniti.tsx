import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';

import { PostCard } from '@/components/PostCard';
import { useAuth } from '@/lib/auth';
import { fetchFeed, fetchMyReactions } from '@/lib/cloud';
import type { Post } from '@/lib/cloud';
import { Bi, T } from '@/lib/i18n';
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
        <View style={styles.toggle}>
          {(['all', 'following'] as const).map((s) => (
            <Pressable key={s} style={[styles.seg, scope === s && styles.segOn]} onPress={() => setScope(s)}>
              <Bi t={s === 'all' ? T.all : T.following} center style={[styles.segText, scope === s && { color: 'white' }]} />
            </Pressable>
          ))}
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
