import { StyleSheet } from 'react-native';
import MapView, { Marker } from 'react-native-maps';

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

/** The phone map (Apple Maps on iOS, Google Maps on Android). The web uses MasjidMap.web.tsx. */
export function MasjidMap({ initialCenter, masjids, isVisited, onSelect, onLongPress, onMoveEnd }: MasjidMapProps) {
  return (
    <MapView
      style={StyleSheet.absoluteFill}
      initialRegion={{ ...initialCenter, latitudeDelta: 0.05, longitudeDelta: 0.05 }}
      showsUserLocation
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
  );
}
