// Flat map fallback (no WebGL needed), used when the browser can't run the 3D MapLibre map.
import 'leaflet/dist/leaflet.css';

import L from 'leaflet';
import { useEffect, useRef } from 'react';

import { theme } from '@/lib/store';
import type { MasjidMapProps } from './MasjidMap';

/** The web map: Leaflet with OpenStreetMap tiles (free, no key). Long-press or right-click adds a masjid. */
export function LeafletMap({ initialCenter, user, masjids, isVisited, onSelect, onLongPress, onMoveEnd }: MasjidMapProps) {
  const box = useRef<HTMLDivElement | null>(null);
  const map = useRef<L.Map | null>(null);
  const pins = useRef<L.LayerGroup | null>(null);
  const me = useRef<L.CircleMarker | null>(null);
  // Keep the latest callbacks without rebuilding the map.
  const cb = useRef({ onSelect, onLongPress, onMoveEnd });
  cb.current = { onSelect, onLongPress, onMoveEnd };

  useEffect(() => {
    if (!box.current || map.current) return;
    const m = L.map(box.current, { zoomControl: false, attributionControl: true })
      .setView([initialCenter.latitude, initialCenter.longitude], 14);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '© OpenStreetMap',
    }).addTo(m);
    m.on('click', () => cb.current.onSelect(null));
    m.on('contextmenu', (e: L.LeafletMouseEvent) => cb.current.onLongPress({ latitude: e.latlng.lat, longitude: e.latlng.lng }));
    m.on('moveend', () => {
      const c = m.getCenter();
      cb.current.onMoveEnd({ latitude: c.lat, longitude: c.lng });
    });
    pins.current = L.layerGroup().addTo(m);
    map.current = m;
    return () => { m.remove(); map.current = null; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Follow the user's location once it is known.
  useEffect(() => {
    if (!map.current || !user) return;
    if (!me.current) {
      me.current = L.circleMarker([user.latitude, user.longitude], { radius: 7, color: '#fff', weight: 3, fillColor: '#3B82F6', fillOpacity: 1 }).addTo(map.current);
      map.current.setView([user.latitude, user.longitude], 15);
    } else {
      me.current.setLatLng([user.latitude, user.longitude]);
    }
  }, [user]);

  // Redraw the masjid pins: green to collect, gold when collected.
  useEffect(() => {
    if (!pins.current) return;
    pins.current.clearLayers();
    for (const mj of masjids) {
      const done = isVisited(mj.id);
      L.circleMarker([mj.latitude, mj.longitude], {
        radius: 10, color: '#fff', weight: 3, fillColor: done ? theme.gold : theme.green, fillOpacity: 1,
      })
        .on('click', (e: L.LeafletMouseEvent) => { L.DomEvent.stopPropagation(e); cb.current.onSelect(mj); })
        .bindTooltip(mj.name, { direction: 'top', offset: [0, -8] })
        .addTo(pins.current);
    }
  }, [masjids, isVisited]);

  // isolation keeps Leaflet's own layers (z-index 400+) underneath the app's banner and buttons.
  return <div ref={box} style={{ position: 'absolute', inset: 0, zIndex: 0, isolation: 'isolate' }} />;
}
