import { router, useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator, Image, RefreshControl, ScrollView, StyleSheet, Text, TextInput, useWindowDimensions, View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Tap } from '@/components/Tap';
import { useAuth } from '@/lib/auth';
import { fetchExplore, photoUrl } from '@/lib/cloud';
import type { Post } from '@/lib/cloud';
import { Bi, fmt, line, T, useLang } from '@/lib/i18n';
import { flag } from '@/lib/countries';
import { STATES } from '@/lib/states';
import { theme } from '@/lib/store';
import { cloudEnabled } from '@/lib/supabase';

// Quiet type and photos at their natural shape in two columns: no counts or likes
// competing with the pictures.
const INK = theme.text;
const SOFT = theme.muted;
const GAP = 6;

export default function ExploreScreen() {
  useLang(); // redraw placeholders and alerts when the language changes
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { session, profile } = useAuth();
  const [country, setCountry] = useState<string | null>(null);
  const [state, setState] = useState<string | null>(null);
  // Countries seen so far, so the chips don't disappear while a filter is on.
  const [knownCountries, setKnownCountries] = useState<Map<string, string>>(new Map([['MY', 'Malaysia']]));
  const [query, setQuery] = useState('');
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(false);
  const [end, setEnd] = useState(false);
  const [failed, setFailed] = useState(false);
  const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const load = useCallback(async (opts: { more?: boolean; co?: string | null; st?: string | null; q?: string } = {}) => {
    if (!session) return;
    setLoading(true);
    setFailed(false);
    try {
      const before = opts.more ? posts[posts.length - 1]?.created_at : undefined;
      const page = await fetchExplore({
        country: opts.co !== undefined ? opts.co : country,
        state: opts.st !== undefined ? opts.st : state,
        query: opts.q ?? query,
        before,
      });
      setPosts((prev) => (opts.more ? [...prev, ...page] : page));
      setKnownCountries((prev) => {
        const next = new Map(prev);
        page.forEach((p) => p.country_code && !next.has(p.country_code) && next.set(p.country_code, p.country ?? p.country_code));
        return next;
      });
      setEnd(page.length < 40);
    } catch {
      setFailed(true); // keep what is on screen and say so
    } finally {
      setLoading(false);
    }
  }, [session, posts, country, state, query]);

  useFocusEffect(useCallback(() => { if (posts.length === 0) load(); }, [session])); // eslint-disable-line react-hooks/exhaustive-deps

  const pickCountry = (c: string | null) => { setCountry(c); setState(null); load({ co: c, st: null }); };
  const pickState = (s: string | null) => { setState(s); load({ st: s }); };
  const onSearch = (text: string) => {
    setQuery(text);
    if (searchTimer.current) clearTimeout(searchTimer.current);
    searchTimer.current = setTimeout(() => load({ q: text }), 350); // wait until typing pauses
  };

  // Masjids with the most photos in the last 7 days, newest photo as the cover.
  const featured = useMemo(() => {
    const weekAgo = Date.now() - 7 * 86400000;
    const by = new Map<string, { post: Post; n: number }>();
    for (const p of posts) {
      if (new Date(p.created_at).getTime() < weekAgo) continue;
      const cur = by.get(p.masjid_id);
      by.set(p.masjid_id, { post: cur?.post ?? p, n: (cur?.n ?? 0) + 1 });
    }
    return [...by.values()].filter((x) => x.n >= 2).sort((a, b) => b.n - a.n).slice(0, 8);
  }, [posts]);

  // Two columns: each photo goes into whichever column is shorter so far.
  const colW = (width - 16 * 2 - GAP) / 2;
  const columns = useMemo(() => {
    const cols: Post[][] = [[], []];
    const h = [0, 0];
    for (const p of posts) {
      const ratio = p.photo_w && p.photo_h ? p.photo_h / p.photo_w : 1;
      const i = h[0] <= h[1] ? 0 : 1;
      cols[i].push(p);
      h[i] += colW * Math.min(Math.max(ratio, 0.6), 1.8) + GAP;
    }
    return cols;
  }, [posts, colW]);

  if (!cloudEnabled || !session || !profile) {
    return (
      <View style={[styles.page, styles.center, { paddingTop: insets.top }]}>
        <Bi t={T.exploreTitle} center style={styles.bigTitle} />
        <Bi t={T.exploreSub} center style={styles.sub} containerStyle={{ marginTop: 10, maxWidth: 280 }} />
        <Tap style={styles.signIn} onPress={() => router.push('/login')}>
          <Bi t={T.signIn} center style={styles.signInText} />
        </Tap>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.page}
      contentContainerStyle={{ paddingTop: insets.top + 12, paddingBottom: 40 }}
      refreshControl={<RefreshControl refreshing={loading && posts.length > 0} onRefresh={() => load()} tintColor={INK} />}
      onScroll={({ nativeEvent: e }) => {
        if (!loading && !end && posts.length && e.layoutMeasurement.height + e.contentOffset.y > e.contentSize.height - 600) load({ more: true });
      }}
      scrollEventThrottle={200}
      keyboardShouldPersistTaps="handled"
    >
      <View style={styles.pad}>
        <Bi t={T.exploreTitle} style={styles.bigTitle} />
        <Bi t={T.exploreSub} style={styles.sub} containerStyle={{ marginTop: 6 }} />
        <TextInput
          style={styles.search}
          value={query}
          onChangeText={onSearch}
          placeholder={line(T.exploreSearch)}
          accessibilityLabel={line(T.exploreSearch)}
          placeholderTextColor={SOFT}
          returnKeyType="search"
          clearButtonMode="while-editing"
        />
      </View>

      {/* Countries as quiet text tabs, the selected one underlined */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.states}>
        {[null, ...knownCountries.keys()].map((c) => {
          const on = country === c;
          return (
            <Tap key={c ?? 'all'} onPress={() => pickCountry(c)} accessibilityState={{ selected: on }} hitSlop={8} style={[styles.stateTab, on && styles.stateOn]}>
              {c ? <Text style={[styles.stateText, on && styles.stateTextOn]}>{flag(c)} {knownCountries.get(c)}</Text>
                : <Bi t={T.all} style={[styles.stateText, on && styles.stateTextOn]} />}
            </Tap>
          );
        })}
      </ScrollView>

      {/* Malaysia: states as a second, smaller row */}
      {country === 'MY' && <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={[styles.states, { paddingTop: 4 }]}>
        {[null, ...STATES].map((s) => {
          const on = state === s;
          return (
            <Tap key={s ?? 'all'} onPress={() => pickState(s)} accessibilityState={{ selected: on }} hitSlop={8} style={[styles.stateTab, on && styles.stateOn]}>
              {s ? <Text style={[styles.stateText, styles.small, on && styles.stateTextOn]}>{s}</Text>
                : <Bi t={T.all} style={[styles.stateText, styles.small, on && styles.stateTextOn]} />}
            </Tap>
          );
        })}
      </ScrollView>}

      {featured.length > 0 && !query && (
        <View style={{ marginTop: 22 }}>
          <Bi t={T.featured} style={[styles.label, styles.pad]} />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, gap: 12, paddingTop: 10 }}>
            {featured.map(({ post, n }) => (
              <Tap key={post.masjid_id} style={{ width: 150 }}
                onPress={() => router.push({ pathname: '/masjid/[id]', params: { id: post.masjid_id, name: post.masjid_name } })}>
                <Image alt="" source={{ uri: photoUrl(post.photo_path) }} style={styles.featuredImg} />
                <Text style={styles.featuredName} numberOfLines={2}>{post.masjid_name}</Text>
                <Bi t={fmt(T.photosCount, { n })} style={styles.featuredMeta} msStyle={{ fontSize: 10 }} />
              </Tap>
            ))}
          </ScrollView>
        </View>
      )}

      <Bi t={T.latest} style={[styles.label, styles.pad, { marginTop: 26, marginBottom: 10 }]} />

      {failed && (
        <View style={[styles.pad, { marginBottom: 16 }]}>
          <Bi t={T.loadError} style={{ color: INK }} />
          <Tap style={styles.retry} onPress={() => load()}><Bi t={T.tryAgain} style={styles.retryText} /></Tap>
        </View>
      )}
      {posts.length === 0 ? (
        failed ? null : loading ? <ActivityIndicator color={INK} style={{ marginTop: 40 }} /> : (
          <View style={[styles.pad, { marginTop: 30 }]}>
            <Bi t={T.nothingHere} center style={styles.emptyTitle} />
            <Bi t={T.nothingHereMsg} center style={styles.sub} containerStyle={{ marginTop: 6 }} />
          </View>
        )
      ) : (
        <View style={[styles.grid, styles.pad]}>
          {columns.map((col, i) => (
            <View key={i} style={{ width: colW, gap: GAP }}>
              {col.map((p) => {
                const ratio = p.photo_w && p.photo_h ? p.photo_h / p.photo_w : 1;
                return (
                  <Tap key={p.id} onPress={() => router.push({ pathname: '/post/[id]', params: { id: p.id } })}
                    accessibilityLabel={`${p.masjid_name}, @${p.profiles?.username ?? ''}`}>
                    <Image alt="" source={{ uri: photoUrl(p.photo_path) }} style={{ width: colW, height: colW * Math.min(Math.max(ratio, 0.6), 1.8), backgroundColor: theme.greenLight }} />
                  </Tap>
                );
              })}
            </View>
          ))}
        </View>
      )}
      {loading && posts.length > 0 && <ActivityIndicator color={SOFT} style={{ marginTop: 20 }} />}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: theme.bg },
  center: { alignItems: 'center', justifyContent: 'center', padding: 32 },
  pad: { paddingHorizontal: 16 },
  bigTitle: { fontSize: 28, fontWeight: '700', color: INK },
  sub: { fontSize: 14, color: SOFT, lineHeight: 20 },
  search: { marginTop: 18, borderBottomWidth: 1, borderBottomColor: theme.slot, paddingVertical: 10, fontSize: 16, color: INK },
  states: { paddingHorizontal: 16, gap: 18, paddingTop: 14 },
  stateTab: { paddingBottom: 6, borderBottomWidth: 1.5, borderBottomColor: 'transparent' },
  stateOn: { borderBottomColor: theme.green },
  stateText: { fontSize: 14, color: SOFT },
  small: { fontSize: 13 },
  stateTextOn: { color: theme.green, fontWeight: '700' },
  label: { fontSize: 18, color: INK, fontWeight: '700' },
  retry: { alignSelf: 'flex-start', minHeight: 44, justifyContent: 'center' },
  retryText: { color: theme.green, fontWeight: '700' },
  featuredImg: { width: 150, height: 190, backgroundColor: theme.greenLight },
  featuredName: { fontSize: 14, color: INK, marginTop: 8, fontWeight: '700' },
  featuredMeta: { fontSize: 12, color: SOFT, marginTop: 2 },
  grid: { flexDirection: 'row', gap: GAP, alignItems: 'flex-start' },
  emptyTitle: { fontSize: 18, color: INK, fontWeight: '700' },
  signIn: { marginTop: 24, minHeight: 48, justifyContent: 'center', backgroundColor: theme.green, borderRadius: 12, paddingHorizontal: 28 },
  signInText: { color: 'white', fontWeight: '700', fontSize: 16 },
});
