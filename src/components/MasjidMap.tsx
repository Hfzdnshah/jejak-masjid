import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import MapView, { Marker } from 'react-native-maps';

import { Tap } from '@/components/Tap';
import { theme } from '@/lib/store';
import type { Masjid } from '@/lib/types';

export type LatLng = { latitude: number; longitude: number };

export type MasjidMapProps = {
  initialCenter: LatLng;
  user: LatLng | null;
  masjids: Masjid[];
  isVisited: (id: string) => boolean;
  onSelect: (m: Masjid | null) => void;
  onLongPress: (at: LatLng) => void;
  onMoveEnd: (center: LatLng) => void;
};

const PITCH = 55;

/** The phone map (Apple Maps on iOS, Google Maps on Android). The web uses MasjidMap.web.tsx.
 *  Camera tilts into 3D on load and a 2D/3D button flips it — all inside Expo Go, no custom build. */
export function MasjidMap({ initialCenter, masjids, isVisited, onSelect, onLongPress, onMoveEnd }: MasjidMapProps) {
  const map = useRef<MapView | null>(null);
  const [is3D, setIs3D] = useState(true);

  // Tilt into the city once the map is ready.
  useEffect(() => {
    const t = setTimeout(() => {
      map.current?.animateCamera(
        { center: initialCenter, pitch: PITCH, heading: -18, zoom: 16 },
        { duration: 1200 },
      );
    }, 400);
    return () => clearTimeout(t);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const toggle = () => {
    const next = !is3D;
    setIs3D(next);
    map.current?.animateCamera({ pitch: next ? PITCH : 0, heading: next ? -18 : 0 }, { duration: 600 });
  };

  return (
    <View style={StyleSheet.absoluteFill}>
      <MapView
        ref={map}
        style={StyleSheet.absoluteFill}
        initialRegion={{ ...initialCenter, latitudeDelta: 0.03, longitudeDelta: 0.03 }}
        showsUserLocation
        showsBuildings
        pitchEnabled
        rotateEnabled
        onRegionChangeComplete={(r) => onMoveEnd({ latitude: r.latitude, longitude: r.longitude })}
        onPress={() => onSelect(null)}
        onLongPress={(e) => onLongPress(e.nativeEvent.coordinate)}
      >
        {masjids.map((m) => (
          <Marker
            key={m.id}
            coordinate={{ latitude: m.latitude, longitude: m.longitude }}
            pinColor={isVisited(m.id) ? theme.gold : theme.green}
            onPress={(e) => {
              e.stopPropagation();
              onSelect(m);
            }}
          />
        ))}
      </MapView>
      <Tap style={styles.toggle} onPress={toggle} accessibilityLabel="Toggle 3D view">
        <Text style={styles.toggleText}>{is3D ? '3D' : '2D'}</Text>
      </Tap>
    </View>
  );
}

const styles = StyleSheet.create({
  toggle: {
    position: 'absolute',
    right: 14,
    bottom: 120,
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: theme.card,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.18,
    shadowRadius: 5,
    shadowOffset: { width: 0, height: 2 },
    elevation: 4,
  },
  toggleText: { fontWeight: '700', color: theme.green, fontSize: 15 },
});
