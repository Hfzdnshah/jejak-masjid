import { router, useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator, Image, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, useWindowDimensions, View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAuth } from '@/lib/auth';
import { fetchExplore, photoUrl } from '@/lib/cloud';
import type { Post } from '@/lib/cloud';
import { Bi, fmt, line, T, useLang } from '@/lib/i18n';
import { flag } from '@/lib/countries';
import { STATES } from '@/lib/states';
import { cloudEnabled } from '@/lib/supabase';

// VSCO-style discovery: white page, quiet type, photos at their natural shape
// in two columns, no counts or likes competing with the pictures.
const INK = '#111111';
const SOFT = '#8A8A8A';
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
  const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const load = useCallback(async (opts: { more?: boolean; co?: string | null; st?: string | null; q?: string } = {}) => {
    if (!session) return;
    setLoading(true);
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
      // Keep what is on screen; pull to refresh tries again.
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
        <Pressable style={styles.signIn} onPress={() => router.push('/login')}>
          <Bi t={T.signIn} center style={styles.signInText} />
        </Pressable>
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
            <Pressable key={c ?? 'all'} onPress={() => pickCountry(c)} style={[styles.stateTab, on && styles.stateOn]}>
              {c ? <Text style={[styles.stateText, on && styles.stateTextOn]}>{flag(c)} {knownCountries.get(c)}</Text>
                : <Bi t={T.all} style={[styles.stateText, on && styles.stateTextOn]} />}
            </Pressable>
          );
        })}
      </ScrollView>

      {/* Malaysia: states as a second, smaller row */}
      {country === 'MY' && <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={[styles.states, { paddingTop: 4 }]}>
        {[null, ...STATES].map((s) => {
          const on = state === s;
          return (
            <Pressable key={s ?? 'all'} onPress={() => pickState(s)} style={[styles.stateTab, on && styles.stateOn]}>
              {s ? <Text style={[styles.stateText, styles.small, on && styles.stateTextOn]}>{s}</Text>
                : <Bi t={T.all} style={[styles.stateText, styles.small, on && styles.stateTextOn]} />}
            </Pressable>
          );
        })}
      </ScrollView>}

      {featured.length > 0 && !query && (
        <View style={{ marginTop: 22 }}>
          <Bi t={T.featured} style={[styles.label, styles.pad]} />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, gap: 12, paddingTop: 10 }}>
            {featured.map(({ post, n }) => (
              <Pressable key={post.masjid_id} style={{ width: 150 }}
                onPress={() => router.push({ pathname: '/masjid/[id]', params: { id: post.masjid_id, name: post.masjid_name } })}>
                <Image source={{ uri: photoUrl(post.photo_path) }} style={styles.featuredImg} />
                <Text style={styles.featuredName} numberOfLines={2}>{post.masjid_name}</Text>
                <Bi t={fmt(T.photosCount, { n })} style={styles.featuredMeta} msStyle={{ fontSize: 10 }} />
              </Pressable>
            ))}
          </ScrollView>
        </View>
      )}

      <Bi t={T.latest} style={[styles.label, styles.pad, { marginTop: 26, marginBottom: 10 }]} />

      {posts.length === 0 ? (
        loading ? <ActivityIndicator color={INK} style={{ marginTop: 40 }} /> : (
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
                  <Pressable key={p.id} onPress={() => router.push({ pathname: '/post/[id]', params: { id: p.id } })}
                    accessibilityLabel={`${p.masjid_name}, @${p.profiles?.username ?? ''}`}>
                    <Image source={{ uri: photoUrl(p.photo_path) }} style={{ width: colW, height: colW * Math.min(Math.max(ratio, 0.6), 1.8), backgroundColor: '#F2F2F2' }} />
                  </Pressable>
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
  page: { flex: 1, backgroundColor: '#FFFFFF' },
  center: { alignItems: 'center', justifyContent: 'center', padding: 32 },
  pad: { paddingHorizontal: 16 },
  bigTitle: { fontSize: 34, fontWeight: '300', color: INK, letterSpacing: -0.5 },
  sub: { fontSize: 14, color: SOFT, lineHeight: 20 },
  search: { marginTop: 18, borderBottomWidth: 1, borderBottomColor: '#E6E6E6', paddingVertical: 10, fontSize: 16, color: INK },
  states: { paddingHorizontal: 16, gap: 18, paddingTop: 14 },
  stateTab: { paddingBottom: 6, borderBottomWidth: 1.5, borderBottomColor: 'transparent' },
  stateOn: { borderBottomColor: INK },
  stateText: { fontSize: 14, color: SOFT },
  small: { fontSize: 13 },
  stateTextOn: { color: INK, fontWeight: '600' },
  label: { fontSize: 13, color: INK, fontWeight: '600' },
  featuredImg: { width: 150, height: 190, backgroundColor: '#F2F2F2' },
  featuredName: { fontSize: 13, color: INK, marginTop: 8, fontWeight: '500' },
  featuredMeta: { fontSize: 12, color: SOFT, marginTop: 2 },
  grid: { flexDirection: 'row', gap: GAP, alignItems: 'flex-start' },
  emptyTitle: { fontSize: 18, color: INK, fontWeight: '400' },
  signIn: { marginTop: 24, borderWidth: 1, borderColor: INK, paddingVertical: 12, paddingHorizontal: 28 },
  signInText: { color: INK, fontWeight: '600' },
});
