import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, Text } from 'react-native';

import { PostCard } from '@/components/PostCard';
import { useAuth } from '@/lib/auth';
import { fetchMyReactions, fetchPost } from '@/lib/cloud';
import type { Post } from '@/lib/cloud';
import { openPostMenu } from '@/lib/postActions';
import { Bi, fmt, line, lines, T, tagPair } from '@/lib/i18n';
import { theme } from '@/lib/store';

// One community post, opened from someone's wall or a masjid page.
export default function PostScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { session } = useAuth();
  const [post, setPost] = useState<Post | null | undefined>(undefined);
  const [reacted, setReacted] = useState(false);

  useEffect(() => { fetchPost(id).then(setPost).catch(() => setPost(null)); }, [id]);
  useEffect(() => {
    if (session) fetchMyReactions(session.user.id, [id]).then((s) => setReacted(s.has(id))).catch(() => {});
  }, [id, session]);

  if (post === undefined) return <ActivityIndicator style={{ marginTop: 60 }} color={theme.green} />;
  if (!post || !session) {
    return <Bi t={T.postGone} center style={{ color: theme.muted }} containerStyle={{ marginTop: 40 }} />;
  }
  return (
    <ScrollView style={{ backgroundColor: theme.bg }} contentContainerStyle={{ paddingTop: 12 }}>
      <PostCard post={post} me={session.user.id} reacted={reacted} onMenu={() => openPostMenu(post, session.user.id, () => router.back())} />
    </ScrollView>
  );
}
