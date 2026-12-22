import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import type { ReactNode } from 'react';

import { Icon } from '@/components/Icon';
import { Tap } from '@/components/Tap';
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
  children?: ReactNode; // sits at the start of the same row
};

// "Sightings": the nearest masjids you haven't collected yet, with how far and
// which way. A nudge to go and claim them.
export function NearbyRadar({ user, masjids, isVisited, onPick, children }: Props) {
  const [open, setOpen] = useState(false);

  const nearest = useMemo(() => {
    if (!user) return [];
    return masjids
      .filter((m) => !isVisited(m.id))
      .map((m) => ({ m, d: haversine(user, m), c: compass(bearing(user, m)) }))
      .sort((a, b) => a.d - b.d)
      .slice(0, 5);
  }, [user, masjids, isVisited]);

  return (
    <View pointerEvents="box-none">
      <View style={styles.bar} pointerEvents="box-none">
        {children}
        {nearest.length > 0 && (
          <Tap style={styles.pill} hitSlop={{ top: 4, bottom: 4 }} accessibilityState={{ expanded: open }} onPress={() => setOpen((x) => !x)}>
            <Icon name="near" size={16} color="white" />
            <Bi t={fmt(T.radarPill, { n: nearest.length })} style={styles.pillText} />
            <Icon name={open ? 'up' : 'down'} size={14} color="white" />
          </Tap>
        )}
      </View>

      {open && nearest.length > 0 && (
        <View style={styles.panel}>
          <Bi t={T.sightings} style={styles.title} />
          <ScrollView style={{ maxHeight: 190 }} showsVerticalScrollIndicator={false}>
            {nearest.map(({ m, d, c }) => (
              <Tap key={m.id} style={styles.row} onPress={() => { onPick(m); setOpen(false); }}>
                <Text style={styles.arrow}>{compassArrow(c)}</Text>
                <View style={{ flex: 1 }}>
                  <Text style={styles.name} numberOfLines={1}>{m.name}</Text>
                  <Text style={styles.sub}>
                    {formatDistance(d)} {c}
                  </Text>
                </View>
                <Icon name="right" size={18} color={theme.muted} />
              </Tap>
            ))}
          </ScrollView>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', justifyContent: 'space-between' },
  pill: {
    flexDirection: 'row', alignItems: 'center', gap: 6, marginLeft: 'auto', minHeight: 36,
    backgroundColor: theme.green, borderRadius: 18, paddingHorizontal: 12,
    shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 6, elevation: 4,
  },
  pillText: { color: 'white', fontWeight: '700', fontSize: 13 },
  panel: {
    marginTop: 8, alignSelf: 'stretch', backgroundColor: theme.card, borderRadius: 14, padding: 12,
    borderWidth: 1, borderColor: theme.border,
    shadowColor: '#000', shadowOpacity: 0.15, shadowRadius: 10, elevation: 4,
  },
  title: { fontWeight: '700', color: theme.text, marginBottom: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 48, paddingVertical: 6, borderTopWidth: 1, borderTopColor: theme.border },
  arrow: { fontSize: 20, color: theme.green, width: 22, textAlign: 'center' },
  name: { color: theme.text, fontWeight: '700', fontSize: 14 },
  sub: { color: theme.muted, fontSize: 12, marginTop: 1 },
});
