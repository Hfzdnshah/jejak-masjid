import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Image,
  KeyboardAvoidingView,
  Platform,
    ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';

import { Icon } from '@/components/Icon';
import { Tap } from '@/components/Tap';
import { useAuth } from '@/lib/auth';
import { formatDistance, haversine } from '@/lib/geo';
import { Bi, fmt, line, lines, T, tagPair, useLang } from '@/lib/i18n';
import { captionProblem } from '@/lib/moderation';
import { reversePlace } from '@/lib/geocode';
import { savePhoto } from '@/lib/photos';
import { normaliseState } from '@/lib/states';
import { ask } from '@/lib/dialog';
import { theme, useStore } from '@/lib/store';
import { PRAYERS, TAGS } from '@/lib/types';
import type { PrayerName, Tag } from '@/lib/types';

function defaultPrayer(): PrayerName {
  const now = new Date();
  const h = now.getHours();
  if (now.getDay() === 5 && h >= 12 && h < 15) return 'Jumaat';
  if (h < 10) return 'Subuh';
  if (h < 16) return 'Zohor';
  if (h < 19) return 'Asar';
  if (h < 20) return 'Maghrib';
  return 'Isyak';
}

export default function CheckInScreen() {
  useLang(); // redraw placeholders and alerts when the language changes
  const { id, name, lat, lon } = useLocalSearchParams<{
    id: string;
    name: string;
    lat: string;
    lon: string;
  }>();
  const { addVisit, location } = useStore();
  const { session, profile } = useAuth();
  const insets = useSafeAreaInsets();
  const signedIn = Boolean(session && profile);
  const [share, setShare] = useState(true);

  // Proximity gate: you must be at the masjid (within 150 m) to claim its stamp.
  const CLAIM_RADIUS_M = 150;
  const [here, setHere] = useState<{ latitude: number; longitude: number } | null>(location);
  const [locating, setLocating] = useState(true);
  const [override, setOverride] = useState(false); // testing: bypass the gate
  const taps = useRef(0);
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
        if (alive) setHere({ latitude: pos.coords.latitude, longitude: pos.coords.longitude });
      } catch {
        // Keep the store's last known location, or none.
      }
      if (alive) setLocating(false);
    })();
    return () => { alive = false; };
  }, []);

  const target = { latitude: Number(lat), longitude: Number(lon) };
  const hasTarget = Number.isFinite(target.latitude) && Number.isFinite(target.longitude);
  const distance = here && hasTarget ? haversine(here, target) : null;
  const tooFar = distance != null && distance > CLAIM_RADIUS_M && !override;
  // Three taps on the distance warning turns the gate off, for testing from your desk.
  const nudgeOverride = () => {
    taps.current += 1;
    if (taps.current >= 3) { setOverride(true); taps.current = 0; }
  };

  const [prayer, setPrayer] = useState<PrayerName>(defaultPrayer());
  const [tags, setTags] = useState<Tag[]>([]);
  const [note, setNote] = useState('');
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const toggleTag = (t: Tag) =>
    setTags((prev) => (prev.includes(t) ? prev.filter((x) => x !== t) : [...prev, t]));

  // A photo is the proof for claiming the stamp: the masjid, its dome, a sign,
  // the mimbar, anything that shows this masjid. It also goes on the user's wall.
  const [photoSize, setPhotoSize] = useState<{ w: number; h: number } | null>(null);
  const pickAsset = (a: ImagePicker.ImagePickerAsset) => {
    setPhotoUri(a.uri);
    setPhotoSize(a.width && a.height ? { w: a.width, h: a.height } : null);
  };

  const takePhoto = async () => {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) {
      ask(line(T.cameraOff), lines(T.cameraOffMsg));
      return;
    }
    // No forced crop: Explore shows photos at their natural shape.
    const result = await ImagePicker.launchCameraAsync({ quality: 0.6 });
    if (!result.canceled) pickAsset(result.assets[0]);
  };

  const pickPhoto = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.6 });
    if (!result.canceled) pickAsset(result.assets[0]);
  };

  const save = async () => {
    if (!photoUri || tooFar) return;
    const problem = share && signedIn ? captionProblem(note) : null;
    if (problem) {
      ask(line(T.editCaption), lines(problem));
      return;
    }
    setSaving(true);
    let savedUri: string;
    try {
      savedUri = await savePhoto(photoUri);
    } catch {
      setSaving(false);
      ask(line(T.photoSaveFail), lines(T.photoSaveFailMsg));
      return;
    }
    let state: string | null = null;
    let country: string | null = null;
    let countryCode: string | null = null;
    try {
      const place = await reversePlace(Number(lat), Number(lon));
      countryCode = place.countryCode;
      country = place.country;
      // Malaysian states get one spelling; elsewhere keep the region as given.
      state = countryCode === 'MY' ? normaliseState(place.region) : place.region;
    } catch {
      // Offline or geocoder unavailable: save without the state.
    }
    const visit = await addVisit({
      masjidId: id,
      masjidName: name,
      state,
      country,
      countryCode,
      prayer,
      photoUri: savedUri,
      photoW: photoSize?.w,
      photoH: photoSize?.h,
      note: note.trim(),
      tags,
      // Uploaded in the background by CloudSync, and retried if offline.
      share: share && signedIn,
    });
    setSaving(false);
    // Show the stamp they just earned.
    router.replace({ pathname: '/stamp/[id]', params: { id: visit.id } });
  };

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={64}>
    <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 32 }} keyboardShouldPersistTaps="handled">
      <Text style={styles.title}>{name}</Text>

      {hasTarget && (
        override ? (
          <View style={styles.proxOk}>
            <Bi t={T.testingOn} style={styles.proxOkText} />
          </View>
        ) : here == null ? (
          <View style={styles.proxWait}>
            <Bi t={locating ? T.checkingLocation : T.noLocationClaim} style={styles.proxWaitText} />
          </View>
        ) : tooFar ? (
          <Tap style={styles.proxFar} onPress={nudgeOverride}>
            <Bi t={fmt(T.tooFar, { d: formatDistance(distance!) })} style={styles.proxFarText} />
            <Bi t={T.getWithin} style={styles.proxFarSub} containerStyle={{ marginTop: 2 }} />
          </Tap>
        ) : (
          <View style={styles.proxOk}>
            <Bi t={T.hereClaim} style={styles.proxOkText} />
          </View>
        )
      )}

      <Bi t={T.photoToClaim} style={styles.label} />
      <Bi t={T.photoHelp} style={styles.help} />
      {photoUri ? (
        <View>
          <Image alt={line(fmt(T.photoOf, { m: name }))} source={{ uri: photoUri }} style={styles.photo} />
          <View style={styles.photoRow}>
            <Tap style={styles.photoBtn} onPress={takePhoto}>
              <Bi t={T.retake} center style={styles.photoBtnText} />
            </Tap>
            <Tap style={styles.photoBtn} onPress={pickPhoto}>
              <Bi t={T.chooseAnother} center style={styles.photoBtnText} />
            </Tap>
          </View>
        </View>
      ) : (
        <View style={styles.photoRow}>
          <Tap style={[styles.photoEmpty, { flex: 2 }]} onPress={takePhoto}>
            <Icon name="camera" size={32} color={theme.green} />
            <Bi t={T.takePhoto} center style={styles.photoEmptyText} />
          </Tap>
          <Tap style={[styles.photoEmpty, { flex: 1 }]} onPress={pickPhoto}>
            <Icon name="photo" size={32} color={theme.green} />
            <Bi t={T.gallery} center style={styles.photoEmptyText} />
          </Tap>
        </View>
      )}

      <Bi t={T.prayer} style={styles.label} />
      <View style={styles.chips}>
        {PRAYERS.map((p) => (
          <Tap
            key={p}
            onPress={() => setPrayer(p)}
            accessibilityState={{ selected: prayer === p }}
            style={[styles.chip, prayer === p && styles.chipOn]}
          >
            <Text style={[styles.chipText, prayer === p && styles.chipTextOn]}>{p}</Text>
          </Tap>
        ))}
      </View>

      <Bi t={T.whatLike} style={styles.label} />
      <View style={styles.chips}>
        {TAGS.map((t) => (
          <Tap
            key={t}
            onPress={() => toggleTag(t)}
            accessibilityState={{ selected: tags.includes(t) }}
            style={[styles.chip, tags.includes(t) && styles.chipOn]}
          >
            <Bi t={tagPair(t)} style={[styles.chipText, tags.includes(t) && styles.chipTextOn]} msStyle={{ fontSize: 11 }} />
          </Tap>
        ))}
      </View>

      <Bi t={T.caption} style={styles.label} />
      <TextInput
        style={styles.input}
        placeholder={line(T.captionPh)}
        accessibilityLabel={line(T.caption)}
        placeholderTextColor={theme.muted}
        value={note}
        onChangeText={setNote}
        multiline
        maxLength={300}
      />

      {signedIn ? (
        <View style={styles.shareRow}>
          <View style={{ flex: 1 }}>
            <Bi t={T.shareTitle} style={styles.shareTitle} />
            <Bi t={T.shareSub} style={styles.shareSub} containerStyle={{ marginTop: 4 }} />
          </View>
          <Switch accessibilityLabel={line(T.shareTitle)} value={share} onValueChange={setShare} trackColor={{ true: theme.green }} />
        </View>
      ) : (
        <Tap style={styles.shareRow} onPress={() => router.push('/login')}>
          <Bi t={T.wallOnly} style={[styles.shareSub, { flex: 1 }]} containerStyle={{ flex: 1 }} />
          <Icon name="right" color={theme.green} />
        </Tap>
      )}

    </ScrollView>
    {/* Always in reach: the form above is longer than a phone screen */}
    <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 12) }]}>
      <Tap
        style={[styles.save, (saving || !photoUri || tooFar) && styles.saveOff]}
        onPress={save}
        disabled={saving || !photoUri || tooFar}
      >
        <Bi
          center
          style={[styles.saveText, (saving || !photoUri || tooFar) && { color: theme.muted }]}
          t={saving ? T.saving : tooFar ? T.tooFarBtn : !photoUri ? T.photoFirst : share && signedIn ? T.claimShare : T.claimWall}
        />
      </Tap>
    </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.bg },
  title: { fontSize: 22, fontWeight: '700', color: theme.text },
  proxFar: { marginTop: 14, backgroundColor: '#FBEEE6', borderRadius: 12, padding: 12 },
  proxFarText: { color: '#A3461B', fontWeight: '700' },
  proxFarSub: { color: '#A3461B', fontSize: 13, lineHeight: 18 },
  proxOk: { marginTop: 14, backgroundColor: theme.greenLight, borderRadius: 12, padding: 12 },
  proxOkText: { color: theme.green, fontWeight: '700' },
  proxWait: { marginTop: 14, backgroundColor: theme.card, borderRadius: 12, padding: 12, borderWidth: 1, borderColor: theme.border },
  proxWaitText: { color: theme.muted, fontWeight: '600' },
  label: { marginTop: 22, marginBottom: 8, fontWeight: '700', color: theme.text },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    borderWidth: 1,
    borderColor: theme.border,
    backgroundColor: theme.card,
    borderRadius: 20,
    minHeight: 40,
    justifyContent: 'center',
    paddingHorizontal: 14,
  },
  chipOn: { backgroundColor: theme.green, borderColor: theme.green },
  chipText: { color: theme.text },
  chipTextOn: { color: 'white', fontWeight: '600' },
  shareRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 20, paddingTop: 16, borderTopWidth: 1, borderTopColor: theme.border },
  shareTitle: { fontWeight: '700', color: theme.text },
  shareSub: { color: theme.muted, fontSize: 13, marginTop: 2, lineHeight: 18 },
  help: { color: theme.muted, marginBottom: 10, lineHeight: 20 },
  photo: { width: '100%', aspectRatio: 1, borderRadius: 14 }, // preview stays square; the saved photo keeps its shape
  photoRow: { flexDirection: 'row', gap: 8, marginTop: 8 },
  photoBtn: { flex: 1, backgroundColor: theme.greenLight, borderRadius: 12, minHeight: 44, justifyContent: 'center', alignItems: 'center' },
  photoBtnText: { color: theme.green, fontWeight: '700' },
  photoEmptyText: { color: theme.green, fontWeight: '700', marginTop: 4 },
  photoEmpty: {
    height: 140,
    borderRadius: 14,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: theme.green,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.greenLight,
  },
  input: {
    minHeight: 80,
    backgroundColor: theme.card,
    borderWidth: 1,
    borderColor: theme.border,
    borderRadius: 12,
    padding: 12,
    color: theme.text,
    textAlignVertical: 'top',
  },
  footer: { paddingHorizontal: 20, paddingTop: 12, backgroundColor: theme.bg, borderTopWidth: 1, borderTopColor: theme.border },
  saveOff: { backgroundColor: theme.border },
  save: {
    backgroundColor: theme.green,
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
  },
  saveText: { color: 'white', fontSize: 17, fontWeight: '700' },
});
