import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, Image, StyleSheet, Text, TextInput, View } from 'react-native';

import { Icon } from '@/components/Icon';
import { Tap } from '@/components/Tap';
import { useAuth } from '@/lib/auth';
import { Bi, fmt, line, T, tr, useLang } from '@/lib/i18n';
import type { Pair } from '@/lib/i18n';
import { theme, useStore } from '@/lib/store';
import { cloudEnabled, CONTACT_EMAIL } from '@/lib/supabase';

// The user's own wall: every photo they used to claim a stamp, newest first.
export default function WallScreen() {
  const { visits, profileName, setProfileName } = useStore();
  const { session, profile, signOut } = useAuth();
  const { lang, setLang } = useLang();
  const pending = visits.filter((v) => v.share && !v.cloudId).length;
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(profileName);

  const posts = useMemo(
    () => visits.filter((v) => v.photoUri).sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [visits],
  );
  const masjidCount = new Set(visits.map((v) => v.masjidId)).size;
  const countryCount = new Set(visits.map((v) => v.countryCode ?? (v.state ? 'MY' : null)).filter(Boolean)).size;
  const name = profile?.display_name || profileName || profile?.username || tr(T.musafir);

  const saveName = () => {
    setProfileName(draft.trim());
    setEditing(false);
  };

  return (
    <FlatList
      style={{ backgroundColor: theme.bg }}
      data={posts}
      keyExtractor={(v) => v.id}
      numColumns={3}
      columnWrapperStyle={{ gap: 2 }}
      contentContainerStyle={{ paddingBottom: 40, gap: 2 }}
      ListHeaderComponent={
        <View style={styles.header}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{name.charAt(0).toUpperCase()}</Text>
          </View>
          {editing ? (
            <View style={styles.editRow}>
              <TextInput
                style={styles.nameInput}
                value={draft}
                onChangeText={setDraft}
                placeholder={line(T.yourName)}
                accessibilityLabel={line(T.yourName)}
                placeholderTextColor={theme.muted}
                autoFocus
                maxLength={30}
                onSubmitEditing={saveName}
                returnKeyType="done"
              />
              <Tap onPress={saveName} style={styles.saveBtn}>
                <Bi t={T.save} center style={styles.saveBtnText} />
              </Tap>
            </View>
          ) : (
            <Tap style={styles.nameRow} accessibilityLabel={`${name}. ${tr(T.editName)}`} onPress={() => { setDraft(profileName); setEditing(true); }}>
              <Text style={styles.name}>{name}</Text>
              <Icon name="edit" size={18} color={theme.muted} />
            </Tap>
          )}
          {profile && <Text style={styles.handle}>@{profile.username}</Text>}
          <View style={styles.stats}>
            <Stat value={posts.length} label={T.photos} />
            <Stat value={masjidCount} label={T.masjids} />
            <Stat value={countryCount} label={T.countries} />
          </View>
          {/* Always labelled in both languages, so anyone can find it */}
          <View style={styles.langRow}>
            <Text style={styles.langLabel}>Language / Bahasa</Text>
            <View style={styles.langSeg}>
              {(['en', 'ms'] as const).map((l) => (
                <Tap key={l} onPress={() => setLang(l)} style={[styles.langBtn, lang === l && styles.langOn]}
                  accessibilityRole="button" accessibilityState={{ selected: lang === l }}>
                  <Text style={[styles.langText, lang === l && { color: 'white' }]}>{l === 'en' ? 'English' : 'Bahasa Melayu'}</Text>
                </Tap>
              ))}
            </View>
          </View>

          {cloudEnabled && (
            <View style={styles.account}>
              {session && profile ? (
                <>
                  <Bi t={pending ? fmt(T.pendingUpload, { n: pending }) : T.sharedShow} style={styles.accountText} />
                  <View style={{ flexDirection: 'row', gap: 16 }}>
                    <Tap hitSlop={12} onPress={() => router.push({ pathname: '/user/[id]', params: { id: profile.id } })}>
                      <Bi t={T.myPublicWall} style={styles.accountLink} />
                    </Tap>
                    <Tap hitSlop={12} onPress={signOut}><Bi t={T.signOut} style={[styles.accountLink, { color: theme.muted }]} /></Tap>
                  </View>
                </>
              ) : (
                <Tap onPress={() => router.push('/login')}>
                  <Bi t={T.localOnly} style={styles.accountText} />
                  <Bi t={T.signIn} style={[styles.accountLink, { marginTop: 6 }]} />
                </Tap>
              )}
              {!!CONTACT_EMAIL && <Bi t={fmt(T.reportProblem, { e: CONTACT_EMAIL })} style={styles.contact} />}
            </View>
          )}
        </View>
      }
      ListEmptyComponent={
        <View style={styles.empty}>
          <Bi t={T.wallEmpty} center style={styles.emptyTitle} />
          <Bi t={T.wallEmptyMsg} center style={styles.emptyText} containerStyle={{ marginTop: 6 }} />
          <Tap style={styles.cta} onPress={() => router.navigate('/')}>
            <Bi t={T.findNearby} center style={styles.ctaText} />
          </Tap>
        </View>
      }
      renderItem={({ item }) => (
        <Tap
          style={styles.tile}
          accessibilityLabel={line(fmt(T.photoOf, { m: item.masjidName }))}
          onPress={() => router.push({ pathname: '/photo/[id]', params: { id: item.id } })}
        >
          <Image alt="" source={{ uri: item.photoUri! }} style={styles.tileImage} />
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
  header: { alignItems: 'center', paddingTop: 20, paddingBottom: 16, paddingHorizontal: 20 },
  avatar: { width: 76, height: 76, borderRadius: 38, backgroundColor: theme.green, alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: theme.gold },
  avatarText: { color: 'white', fontSize: 32, fontWeight: '700' },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44, marginTop: 6 },
  name: { fontSize: 22, fontWeight: '700', color: theme.text },
  editRow: { flexDirection: 'row', gap: 8, marginTop: 10, alignSelf: 'stretch' },
  nameInput: { flex: 1, backgroundColor: theme.card, borderWidth: 1, borderColor: theme.border, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8, fontSize: 16, color: theme.text },
  saveBtn: { backgroundColor: theme.green, borderRadius: 10, paddingHorizontal: 14, justifyContent: 'center' },
  saveBtnText: { color: 'white', fontWeight: '700' },
  handle: { color: theme.muted },
  langRow: { alignSelf: 'stretch', marginTop: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  langLabel: { color: theme.muted, fontSize: 13 },
  langSeg: { flexDirection: 'row', backgroundColor: theme.greenLight, borderRadius: 10, padding: 3 },
  langBtn: { minHeight: 36, justifyContent: 'center', paddingHorizontal: 12, borderRadius: 8 },
  langOn: { backgroundColor: theme.green },
  langText: { color: theme.green, fontWeight: '700', fontSize: 13 },
  account: { alignSelf: 'stretch', marginTop: 16, paddingTop: 14, borderTopWidth: 1, borderTopColor: theme.border, gap: 8 },
  accountText: { color: theme.muted, lineHeight: 20 },
  accountLink: { color: theme.green, fontWeight: '700' },
  contact: { color: theme.muted, fontSize: 12 },
  stats: { flexDirection: 'row', alignSelf: 'stretch', marginTop: 16 },
  statValue: { fontSize: 20, fontWeight: '700', color: theme.text },
  statLabel: { color: theme.muted, fontSize: 13 },
  tile: { flex: 1 / 3, aspectRatio: 1 },
  tileImage: { width: '100%', height: '100%', backgroundColor: theme.greenLight },
  empty: { alignItems: 'center', padding: 24 },
  emptyTitle: { fontSize: 18, fontWeight: '700', color: theme.text },
  emptyText: { color: theme.muted, textAlign: 'center', marginTop: 6, lineHeight: 20 },
  cta: { marginTop: 16, minHeight: 48, justifyContent: 'center', backgroundColor: theme.green, borderRadius: 12, paddingHorizontal: 20 },
  ctaText: { color: 'white', fontWeight: '700' },
});
