import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { Bi, fmt, line, lines, T, tagPair, useLang } from '@/lib/i18n';
import { theme, useStore } from '@/lib/store';

// Opened by long-pressing the map where a masjid or surau is missing.
export default function AddMasjidScreen() {
  useLang(); // redraw placeholders and alerts when the language changes
  const { lat, lon } = useLocalSearchParams<{ lat: string; lon: string }>();
  const { addMasjid } = useStore();
  const [name, setName] = useState('');
  const [kind, setKind] = useState<'masjid' | 'surau'>('masjid');

  const save = () => {
    const m = addMasjid({
      name: name.trim(),
      kind,
      latitude: Number(lat),
      longitude: Number(lon),
    });
    router.replace({
      pathname: '/checkin/[id]',
      params: { id: m.id, name: m.name, lat, lon },
    });
  };

  return (
    <View style={styles.container}>
      <Bi t={T.addHelp} style={styles.help} />

      <Bi t={T.name} style={styles.label} />
      <TextInput
        style={styles.input}
        placeholder={line(T.namePh)}
        placeholderTextColor={theme.muted}
        value={name}
        onChangeText={setName}
        autoFocus
      />

      <Bi t={T.type} style={styles.label} />
      <View style={styles.row}>
        {(['masjid', 'surau'] as const).map((k) => (
          <Pressable
            key={k}
            onPress={() => setKind(k)}
            style={[styles.chip, kind === k && styles.chipOn]}
          >
            <Text style={[styles.chipText, kind === k && styles.chipTextOn]}>
              {k === 'masjid' ? 'Masjid' : 'Surau'}
            </Text>
          </Pressable>
        ))}
      </View>

      <Pressable
        style={[styles.save, !name.trim() && { opacity: 0.5 }]}
        onPress={save}
        disabled={!name.trim()}
      >
        <Bi t={T.addAndCheckIn} center style={styles.saveText} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.bg, padding: 20 },
  help: { color: theme.muted, lineHeight: 20 },
  label: { marginTop: 22, marginBottom: 8, fontWeight: '700', color: theme.text },
  input: {
    backgroundColor: theme.card,
    borderWidth: 1,
    borderColor: theme.border,
    borderRadius: 12,
    padding: 12,
    color: theme.text,
    fontSize: 16,
  },
  row: { flexDirection: 'row', gap: 8 },
  chip: {
    borderWidth: 1,
    borderColor: theme.border,
    backgroundColor: theme.card,
    borderRadius: 20,
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
  chipOn: { backgroundColor: theme.green, borderColor: theme.green },
  chipText: { color: theme.text },
  chipTextOn: { color: 'white', fontWeight: '600' },
  save: {
    marginTop: 32,
    backgroundColor: theme.green,
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
  },
  saveText: { color: 'white', fontSize: 17, fontWeight: '800' },
});
