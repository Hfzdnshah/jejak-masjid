import { router, useLocalSearchParams } from 'expo-router';
import { Image, ScrollView, Share, StyleSheet, Text, View } from 'react-native';

import { Icon } from '@/components/Icon';
import { Tap } from '@/components/Tap';
import { deletePost } from '@/lib/cloud';
import { Bi, fmt, line, lines, T, tagPair, useLang } from '@/lib/i18n';
import { ask } from '@/lib/dialog';
import { theme, useStore } from '@/lib/store';

// One post on the wall: the photo, where and when, and the caption.
export default function PhotoScreen() {
  useLang(); // redraw placeholders and alerts when the language changes
  const { id } = useLocalSearchParams<{ id: string }>();
  const { visits, removeVisit } = useStore();
  const post = visits.find((v) => v.id === id);

  if (!post || !post.photoUri) {
    return (
      <View style={[styles.container, { alignItems: 'center', justifyContent: 'center' }]}>
        <Bi t={T.deleted} center style={{ color: theme.muted }} />
      </View>
    );
  }

  const date = new Date(post.createdAt).toLocaleDateString('en-MY', { day: 'numeric', month: 'long', year: 'numeric' });

  const share = () =>
    Share.share({
      url: post.photoUri!, // iOS shares the image itself
      message: `${post.masjidName}${post.note ? ` · ${post.note}` : ''} (Jejak Masjid)`,
    }).catch(() => {}); // closing the share sheet is not an error

  const remove = () =>
    ask(line(T.deletePostQ), lines(T.deletePostMsg), [
      { text: line(T.cancel), style: 'cancel' },
      {
        text: line(T.delete),
        style: 'destructive',
        onPress: async () => {
          if (post.cloudId) {
            try {
              await deletePost(post.cloudId, post.cloudPath ?? undefined);
            } catch {
              ask(line(T.deleteFail), lines(T.checkInternet));
              return;
            }
          }
          removeVisit(post.id);
          router.back();
        },
      },
    ]);

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 40 }}>
      <Image alt={line(fmt(T.photoOf, { m: post.masjidName }))} source={{ uri: post.photoUri }} style={styles.photo} />
      <View style={styles.body}>
        <Tap style={styles.place} onPress={() => router.push({ pathname: '/masjid/[id]', params: { id: post.masjidId } })}>
          <Text style={styles.name}>{post.masjidName}</Text>
          <Icon name="right" color={theme.muted} />
        </Tap>
        <Text style={styles.meta}>
          {[post.prayer, date, post.state].filter(Boolean).join(', ')}
        </Text>
        {!!post.note && <Text style={styles.caption}>{post.note}</Text>}

        <View style={styles.row}>
          <Tap style={styles.button} onPress={share}>
            <Bi t={T.share} center style={styles.buttonText} />
          </Tap>
          <Tap style={[styles.button, styles.danger]} onPress={remove}>
            <Bi t={T.delete} center style={[styles.buttonText, { color: theme.danger }]} />
          </Tap>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.bg },
  photo: { width: '100%', aspectRatio: 1, backgroundColor: theme.greenLight },
  body: { padding: 20 },
  place: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44 },
  name: { flexShrink: 1, fontSize: 20, fontWeight: '700', color: theme.text },
  meta: { color: theme.muted },
  caption: { fontSize: 16, color: theme.text, marginTop: 12, lineHeight: 23 },
  row: { flexDirection: 'row', gap: 10, marginTop: 24 },
  button: { flex: 1, backgroundColor: theme.green, borderRadius: 12, paddingVertical: 13, alignItems: 'center' },
  danger: { backgroundColor: 'transparent', borderWidth: 1, borderColor: theme.border },
  buttonText: { color: 'white', fontWeight: '700' },
});
