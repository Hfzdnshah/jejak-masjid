import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Animated, Image, Pressable, StyleSheet, Text, View } from 'react-native';

import { Icon } from '@/components/Icon';
import { Tap } from '@/components/Tap';
import { photoUrl, setReaction } from '@/lib/cloud';
import type { Post } from '@/lib/cloud';
import { fmt, T, tr, useLang } from '@/lib/i18n';
import { theme } from '@/lib/store';

export function PostCard({ post, onMenu, me, reacted = false }: { post: Post; onMenu: () => void; me?: string; reacted?: boolean }) {
  useLang();
  // MasyaAllah reaction: tap the button, or double-tap the photo.
  const [mine, setMine] = useState(reacted);
  const [count, setCount] = useState(post.reactions?.[0]?.count ?? 0);
  useEffect(() => setMine(reacted), [reacted]);
  const burst = useRef(new Animated.Value(0)).current;
  const lastTap = useRef(0);

  const toggle = async (on: boolean) => {
    if (!me || on === mine) return;
    setMine(on);
    setCount((c) => c + (on ? 1 : -1));
    try {
      await setReaction(me, post.id, on);
    } catch {
      setMine(!on); // undo if it didn't save
      setCount((c) => c + (on ? -1 : 1));
    }
  };
  const onPhotoPress = () => {
    const now = Date.now();
    if (now - lastTap.current < 300) {
      toggle(true);
      burst.setValue(0);
      Animated.sequence([
        Animated.spring(burst, { toValue: 1, friction: 4, useNativeDriver: true }),
        Animated.timing(burst, { toValue: 0, duration: 260, delay: 350, useNativeDriver: true }),
      ]).start();
    }
    lastTap.current = now;
  };

  const name = post.profiles?.display_name || post.profiles?.username || tr(T.musafir);
  const date = new Date(post.created_at).toLocaleDateString('en-MY', { day: 'numeric', month: 'short' });
  return (
    <View style={styles.card}>
      <View style={styles.head}>
        <Tap style={styles.who} onPress={() => router.push({ pathname: '/user/[id]', params: { id: post.user_id } })}>
          <View style={styles.avatar}><Text style={styles.avatarText}>{name.charAt(0).toUpperCase()}</Text></View>
          <View>
            <Text style={styles.name}>{name}</Text>
            {post.profiles?.username && <Text style={styles.handle}>@{post.profiles.username}</Text>}
          </View>
        </Tap>
        <Tap onPress={onMenu} hitSlop={12} accessibilityLabel={tr(T.postOptions)}>
          <Icon name="more" size={24} color={theme.muted} />
        </Tap>
      </View>
      {/* Not a button to screen readers: the MasyaAllah button below does the same */}
      <Pressable onPress={onPhotoPress} accessible={false} tabIndex={-1}>
        <Image
          alt={tr(fmt(T.photoOf, { m: post.masjid_name }))}
          source={{ uri: photoUrl(post.photo_path) }}
          style={[styles.photo, post.photo_w && post.photo_h ? { aspectRatio: Math.max(post.photo_w / post.photo_h, 0.6) } : null]}
        />
        <Animated.View pointerEvents="none" style={[styles.burst, { opacity: burst, transform: [{ scale: burst.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1.15] }) }] }]}><Icon name="star" size={96} color={theme.gold} filled /></Animated.View>
      </Pressable>
      <View style={styles.actions}>
        <Tap onPress={() => toggle(!mine)} style={[styles.react, mine && styles.reactOn]} accessibilityRole="button" accessibilityState={{ selected: mine }}>
          <Icon name="star" size={18} color={mine ? theme.night : theme.goldText} filled={mine} />
          <Text style={styles.reactText}>{T.masyaallah[0]}</Text>
        </Tap>
        {count > 0 && <Text style={styles.count}>{count}</Text>}
      </View>
      <View style={styles.body}>
        <Tap onPress={() => router.push({ pathname: '/masjid/[id]', params: { id: post.masjid_id } })}>
          <Text style={styles.masjid}>{post.masjid_name}</Text>
        </Tap>
        <Text style={styles.meta}>{[post.prayer, date, post.state].filter(Boolean).join(', ')}</Text>
        {!!post.caption && <Text style={styles.caption}>{post.caption}</Text>}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: theme.card, marginBottom: 12, borderTopWidth: 1, borderBottomWidth: 1, borderColor: theme.border },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 12 },
  who: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  avatar: { width: 36, height: 36, borderRadius: 18, backgroundColor: theme.green, alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: 'white', fontWeight: '700' },
  name: { fontWeight: '700', color: theme.text },
  handle: { color: theme.muted, fontSize: 12 },
  photo: { width: '100%', aspectRatio: 1, backgroundColor: theme.greenLight },
  body: { paddingHorizontal: 12, paddingBottom: 12, paddingTop: 4 },
  burst: { position: 'absolute', alignSelf: 'center', top: '38%' },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 12, paddingTop: 10 },
  react: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44, borderWidth: 1, borderColor: theme.border, borderRadius: 22, paddingHorizontal: 14 },
  reactOn: { backgroundColor: theme.gold, borderColor: theme.gold },
  reactText: { fontWeight: '700', color: theme.text, fontSize: 13 },
  count: { color: theme.muted, fontSize: 13, fontWeight: '600' },
  masjid: { fontWeight: '700', color: theme.green, fontSize: 15 },
  meta: { color: theme.muted, fontSize: 13, marginTop: 2 },
  caption: { color: theme.text, marginTop: 8, lineHeight: 21 },
});
