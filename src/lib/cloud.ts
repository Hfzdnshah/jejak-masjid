import { readPhotoBytes } from './photos';

import { supabase } from './supabase';
import type { Visit } from './types';

export type Post = {
  id: string;
  user_id: string;
  masjid_id: string;
  masjid_name: string;
  state: string | null;
  country: string | null;
  country_code: string | null;
  prayer: string;
  caption: string | null;
  photo_path: string;
  photo_w: number | null;
  photo_h: number | null;
  created_at: string;
  profiles: { username: string; display_name: string | null } | null;
  reactions?: { count: number }[];
};

const POST_FIELDS =
  'id, user_id, masjid_id, masjid_name, state, country, country_code, prayer, caption, photo_path, photo_w, photo_h, created_at, profiles!checkins_user_id_fkey(username, display_name), reactions(count)';
// profiles is named by its link: reactions also connects posts and profiles, so a plain
// profiles(...) is ambiguous and Supabase answers 300 Multiple Choices.
const PAGE = 30;

export function photoUrl(path: string): string {
  return supabase.storage.from('wall').getPublicUrl(path).data.publicUrl;
}

/** Upload the photo, then create the post. Returns the new post id. */
export async function publishVisit(visit: Visit, userId: string, masjid?: { latitude: number; longitude: number }) {
  if (!visit.photoUri) throw new Error('No photo');
  const ext = (visit.photoUri.split('.').pop() || 'jpg').toLowerCase();
  const path = `${userId}/${visit.id}.${ext}`;
  const bytes = await readPhotoBytes(visit.photoUri);
  const type = ext === 'png' ? 'image/png' : ext === 'heic' ? 'image/heic' : 'image/jpeg';

  const up = await supabase.storage.from('wall').upload(path, bytes, { contentType: type, upsert: true });
  if (up.error) throw up.error;

  const { data, error } = await supabase
    .from('checkins')
    .insert({
      masjid_id: visit.masjidId,
      masjid_name: visit.masjidName,
      masjid_lat: masjid?.latitude ?? null,
      masjid_lon: masjid?.longitude ?? null,
      state: visit.state,
      country: visit.country ?? null,
      country_code: visit.countryCode && /^[A-Z]{2}$/.test(visit.countryCode) ? visit.countryCode : null,
      prayer: visit.prayer,
      caption: visit.note || null,
      tags: visit.tags,
      photo_path: path,
      photo_w: visit.photoW ?? null,
      photo_h: visit.photoH ?? null,
      created_at: visit.createdAt,
    })
    .select('id')
    .single();
  if (error) throw error;
  return data.id as string;
}

/** Which of these posts the user has already said MasyaAllah to. */
export async function fetchMyReactions(me: string, postIds: string[]): Promise<Set<string>> {
  if (postIds.length === 0) return new Set();
  const { data } = await supabase.from('reactions').select('checkin_id').eq('user_id', me).in('checkin_id', postIds);
  return new Set((data ?? []).map((r) => r.checkin_id as string));
}

export async function setReaction(me: string, postId: string, on: boolean) {
  if (on) {
    const { error } = await supabase.from('reactions').insert({ checkin_id: postId });
    if (error && error.code !== '23505') throw error; // 23505: already reacted
  } else {
    const { error } = await supabase.from('reactions').delete().eq('user_id', me).eq('checkin_id', postId);
    if (error) throw error;
  }
}

export async function deletePost(postId: string, photoPath?: string) {
  const { error } = await supabase.from('checkins').delete().eq('id', postId);
  if (error) throw error; // never say it is deleted when it is not
  if (photoPath) await supabase.storage.from('wall').remove([photoPath]);
}

/** Community feed: everyone, or only people you follow. */
export async function fetchFeed(scope: 'all' | 'following', userId: string, before?: string): Promise<Post[]> {
  let q = supabase.from('checkins').select(POST_FIELDS).order('created_at', { ascending: false }).limit(PAGE);
  if (before) q = q.lt('created_at', before);
  if (scope === 'following') {
    const { data: f } = await supabase.from('follows').select('following').eq('follower', userId);
    const ids = (f ?? []).map((r) => r.following);
    if (ids.length === 0) return [];
    q = q.in('user_id', ids);
  }
  const { data, error } = await q;
  if (error) throw error;
  return (data ?? []) as unknown as Post[];
}

/** Explore: newest public photos, optionally for one state or matching a masjid name. */
export async function fetchExplore(opts: { country?: string | null; state?: string | null; query?: string; before?: string }): Promise<Post[]> {
  let q = supabase.from('checkins').select(POST_FIELDS).order('created_at', { ascending: false }).limit(40);
  if (opts.country) q = q.eq('country_code', opts.country);
  if (opts.state) q = q.eq('state', opts.state);
  const text = opts.query?.trim().replace(/[%_,()]/g, ' ');
  if (text) q = q.ilike('masjid_name', `%${text}%`);
  if (opts.before) q = q.lt('created_at', opts.before);
  const { data, error } = await q;
  if (error) throw error;
  return (data ?? []) as unknown as Post[];
}

export async function fetchUserPosts(userId: string): Promise<Post[]> {
  const { data, error } = await supabase
    .from('checkins').select(POST_FIELDS).eq('user_id', userId)
    .order('created_at', { ascending: false }).limit(90);
  if (error) throw error;
  return (data ?? []) as unknown as Post[];
}

export async function fetchMasjidPosts(masjidId: string): Promise<Post[]> {
  const { data, error } = await supabase
    .from('checkins').select(POST_FIELDS).eq('masjid_id', masjidId)
    .order('created_at', { ascending: false }).limit(30);
  if (error) throw error;
  return (data ?? []) as unknown as Post[];
}

export async function fetchPost(postId: string): Promise<Post | null> {
  const { data } = await supabase.from('checkins').select(POST_FIELDS).eq('id', postId).maybeSingle();
  return (data as unknown as Post) ?? null;
}

export async function fetchProfile(userId: string) {
  const [{ data: profile }, followers, following] = await Promise.all([
    supabase.from('profiles').select('id, username, display_name').eq('id', userId).maybeSingle(),
    supabase.from('follows').select('*', { count: 'exact', head: true }).eq('following', userId),
    supabase.from('follows').select('*', { count: 'exact', head: true }).eq('follower', userId),
  ]);
  return { profile, followers: followers.count ?? 0, following: following.count ?? 0 };
}

export async function isFollowing(me: string, them: string) {
  const { count } = await supabase.from('follows').select('*', { count: 'exact', head: true })
    .eq('follower', me).eq('following', them);
  return (count ?? 0) > 0;
}

export async function setFollowing(me: string, them: string, follow: boolean) {
  const { error } = follow
    ? await supabase.from('follows').insert({ following: them })
    : await supabase.from('follows').delete().eq('follower', me).eq('following', them);
  if (error && error.code !== '23505') throw error; // 23505: already following
}

export async function blockUser(me: string, them: string) {
  const { error } = await supabase.from('blocks').insert({ blocked: them });
  if (error && error.code !== '23505') throw error; // 23505: already blocked
  // Blocking also removes any follow in either direction.
  await supabase.from('follows').delete().eq('follower', me).eq('following', them);
}

export async function reportPost(postId: string, reason: string) {
  const { error } = await supabase.from('reports').insert({ checkin_id: postId, reason });
  // 23505 = already reported by this user: treat as done.
  if (error && error.code !== '23505') throw error;
}

// ---------- Game layer: friendly leaderboards ----------
export type LeaderboardMetric = 'masjids' | 'streak' | 'countries';
export type LeaderRow = {
  username: string;
  display_name: string | null;
  xp: number;
  level: number;
  masjid_count: number;
  longest_streak: number;
  countries_count: number;
};

/** Public, read-only ranking. Returns names + tallies only (see schema.sql). */
export async function fetchLeaderboard(metric: LeaderboardMetric): Promise<LeaderRow[]> {
  const { data, error } = await supabase.rpc('leaderboard', { metric });
  if (error) throw error;
  return (data ?? []) as LeaderRow[];
}

export type MyStats = {
  xp: number;
  level: number;
  masjid_count: number;
  longest_streak: number;
  countries_count: number;
};

/** Push the user's own tallies to their profile, for the leaderboard. */
export async function updateMyStats(userId: string, s: MyStats) {
  const { error } = await supabase.from('profiles').update(s).eq('id', userId);
  if (error) throw error;
}
