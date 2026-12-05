import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';

import { bearing, compass, compassArrow, formatDistance, haversine } from '@/lib/geo';
import type { Coords } from '@/lib/geo';
import { Bi, fmt, T } from '@/lib/i18n';
import { theme } from '@/lib/store';
import type { Masjid } from '@/lib/types';

type Props = {
  user: Coords | null;
  masjids: Masjid[];
  isVisited: (id: string) => boolean;
  onPick: (m: Masjid) => void;
  style?: StyleProp<ViewStyle>;
};

// "Sightings": the nearest masjids you haven't collected yet, with how far and
// which way. A nudge to go and claim them.
export function NearbyRadar({ user, masjids, isVisited, onPick, style }: Props) {
  const [open, setOpen] = useState(false);

  const nearest = useMemo(() => {
    if (!user) return [];
    return masjids
      .filter((m) => !isVisited(m.id))
      .map((m) => ({ m, d: haversine(user, m), c: compass(bearing(user, m)) }))
      .sort((a, b) => a.d - b.d)
      .slice(0, 5);
  }, [user, masjids, isVisited]);

  if (!user || nearest.length === 0) return null;

  return (
    <View style={[styles.wrap, style]}>
      <Pressable style={styles.pill} onPress={() => setOpen((x) => !x)}>
        <Bi t={fmt(T.radarPill, { n: nearest.length })} style={styles.pillText} />
        <Text style={styles.pillText}>{open ? '▾' : '▸'}</Text>
      </Pressable>

      {open && (
        <View style={styles.panel}>
          <Bi t={T.sightings} style={styles.title} />
          <ScrollView style={{ maxHeight: 190 }} showsVerticalScrollIndicator={false}>
            {nearest.map(({ m, d, c }) => (
              <Pressable key={m.id} style={styles.row} onPress={() => onPick(m)}>
                <Text style={styles.arrow}>{compassArrow(c)}</Text>
                <View style={{ flex: 1 }}>
                  <Text style={styles.name} numberOfLines={1}>{m.name}</Text>
                  <Text style={styles.sub}>
                    {formatDistance(d)} · {c}
                  </Text>
                </View>
                <Text style={styles.go}>›</Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'flex-end' },
  pill: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: theme.night, borderRadius: 20, paddingHorizontal: 14, paddingVertical: 9,
    shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 6, elevation: 4,
  },
  pillText: { color: 'white', fontWeight: '800', fontSize: 13 },
  panel: {
    marginTop: 8, alignSelf: 'stretch', backgroundColor: theme.card, borderRadius: 14, padding: 12,
    borderWidth: 1, borderColor: theme.border,
    shadowColor: '#000', shadowOpacity: 0.15, shadowRadius: 10, elevation: 4,
  },
  title: { fontWeight: '800', color: theme.text, marginBottom: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8, borderTopWidth: 1, borderTopColor: theme.border },
  arrow: { fontSize: 20, color: theme.green, width: 22, textAlign: 'center' },
  name: { color: theme.text, fontWeight: '700', fontSize: 14 },
  sub: { color: theme.muted, fontSize: 12, marginTop: 1 },
  go: { color: theme.green, fontWeight: '800', fontSize: 18 },
});
