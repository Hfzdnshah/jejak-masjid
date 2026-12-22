import 'maplibre-gl/dist/maplibre-gl.css';

import maplibregl from 'maplibre-gl';
import { Component, useEffect, useRef } from 'react';
import type { ReactNode } from 'react';

import { line, T } from '@/lib/i18n';
import { theme } from '@/lib/store';
import { LeafletMap } from './MasjidMapLeaflet.web';
import type { MasjidMapProps } from './MasjidMap';

/** True if this browser can run WebGL (MapLibre needs it; some phones/browsers turn it off). */
function webglSupported(): boolean {
  try {
    const c = document.createElement('canvas');
    return !!(window.WebGLRenderingContext && (c.getContext('webgl') || c.getContext('experimental-webgl')));
  } catch {
    return false;
  }
}

// Free 3D vector map: OpenFreeMap "liberty" style (no API key), rendered with MapLibre GL.
// Buildings extrude in 3D and the camera is tilted so you "fly into" the city, like KL Flow.
const STYLE = 'https://tiles.openfreemap.org/styles/liberty';
const PITCH = 55;

function dot(color: string, size: number): HTMLDivElement {
  const el = document.createElement('div');
  el.style.cssText = `width:${size}px;height:${size}px;border-radius:50%;background:${color};border:3px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,.4);cursor:pointer`;
  return el;
}

/** Collected masjids are gold with a tick, so colour is not the only difference. */
function pin(done: boolean): HTMLButtonElement {
  const el = document.createElement('button');
  el.type = 'button';
  el.style.cssText = 'width:36px;height:36px;padding:0;border:0;background:none;cursor:pointer;display:grid;place-items:center';
  const face = dot(done ? theme.gold : theme.green, 24);
  face.style.boxSizing = 'border-box';
  if (done) face.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#0E1729" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" style="display:block"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  el.append(face);
  return el;
}

/** The web map: MapLibre GL + OpenFreeMap (free, no key), 3D buildings, tilt and rotate. */
function MapLibreMap({ initialCenter, user, masjids, isVisited, onSelect, onLongPress, onMoveEnd }: MasjidMapProps) {
  const box = useRef<HTMLDivElement | null>(null);
  const map = useRef<maplibregl.Map | null>(null);
  const ready = useRef(false);
  const markers = useRef<maplibregl.Marker[]>([]);
  const me = useRef<maplibregl.Marker | null>(null);
  // Keep the latest callbacks without rebuilding the map.
  const cb = useRef({ onSelect, onLongPress, onMoveEnd });
  cb.current = { onSelect, onLongPress, onMoveEnd };

  const failed = useRef(false);
  useEffect(() => {
    if (!box.current || map.current || failed.current) return;
    let m: maplibregl.Map;
    try {
      m = new maplibregl.Map({
      container: box.current,
      style: STYLE,
      center: [initialCenter.longitude, initialCenter.latitude],
      zoom: 15,
      pitch: PITCH,
      bearing: -18,
        attributionControl: { compact: true },
      });
    } catch {
      // No WebGL (or GL init failed): tell the boundary to show the flat map instead.
      failed.current = true;
      throw new Error('maplibre-webgl-unavailable');
    }
    m.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'bottom-right');
    m.on('load', () => {
      ready.current = true;
      // Liberty ships 3D building extrusions; make sure they are visible even at this zoom.
      try {
        if (m.getLayer('building-3d')) m.setLayerZoomRange('building-3d', 12, 24);
      } catch {
        /* style may name the layer differently; the default 3D buildings still render */
      }
      drawMasjids();
      if (user) placeUser(user);
    });
    m.on('click', () => cb.current.onSelect(null));
    // iPhone Safari never sends 'contextmenu' for a long press, so time the touch ourselves.
    // Android sends both: whichever comes first wins.
    let lastPress = 0;
    const press = (p: maplibregl.LngLat) => {
      if (Date.now() - lastPress < 1000) return;
      lastPress = Date.now();
      cb.current.onLongPress({ latitude: p.lat, longitude: p.lng });
    };
    let hold: ReturnType<typeof setTimeout> | undefined;
    let from: maplibregl.Point | null = null;
    const letGo = () => { clearTimeout(hold); from = null; };
    m.on('touchstart', (e) => {
      letGo();
      if (e.points.length !== 1 || (e.originalEvent.target as Element)?.closest?.('.maplibregl-marker')) return;
      from = e.point;
      hold = setTimeout(() => press(e.lngLat), 600);
    });
    m.on('touchmove', (e) => { if (!from || e.points.length !== 1 || e.point.dist(from) > 10) letGo(); });
    m.on('touchend', letGo);
    m.on('touchcancel', letGo);
    m.on('contextmenu', (e) => press(e.lngLat));
    m.on('moveend', () => {
      const c = m.getCenter();
      cb.current.onMoveEnd({ latitude: c.lat, longitude: c.lng });
    });
    map.current = m;
    return () => { letGo(); m.remove(); map.current = null; ready.current = false; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  function placeUser(u: { latitude: number; longitude: number }) {
    if (!map.current) return;
    if (!me.current) {
      me.current = new maplibregl.Marker({ element: dot('#3B82F6', 16) })
        .setLngLat([u.longitude, u.latitude])
        .addTo(map.current);
      map.current.easeTo({ center: [u.longitude, u.latitude], zoom: 15, pitch: PITCH });
    } else {
      me.current.setLngLat([u.longitude, u.latitude]);
    }
  }

  function drawMasjids() {
    if (!map.current || !ready.current) return;
    markers.current.forEach((mk) => mk.remove());
    markers.current = masjids.map((mj) => {
      const el = pin(isVisited(mj.id));
      el.title = mj.name;
      el.addEventListener('click', (ev) => { ev.stopPropagation(); cb.current.onSelect(mj); });
      const mk = new maplibregl.Marker({ element: el }).setLngLat([mj.longitude, mj.latitude]).addTo(map.current!);
      // After addTo: MapLibre puts its own "Map marker" label on the element.
      el.setAttribute('aria-label', `${mj.name}, ${line(isVisited(mj.id) ? T.collected : T.notCollected)}`);
      return mk;
    });
  }

  // Follow the user's location once it is known.
  useEffect(() => { if (user) placeUser(user); }, [user]); // eslint-disable-line react-hooks/exhaustive-deps

  // Redraw the masjid pins when the list or visited-state changes.
  useEffect(() => { drawMasjids(); }, [masjids, isVisited]); // eslint-disable-line react-hooks/exhaustive-deps

  // isolation keeps the map's own stacking context below the app's banner and buttons.
  return <div ref={box} style={{ position: 'absolute', inset: 0, zIndex: 0, isolation: 'isolate' }} />;
}

// If MapLibre throws at any point (e.g. WebGL dies mid-session), fall back to the flat map
// instead of white-screening the whole app.
class MapErrorBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

/** Picks the 3D MapLibre map when WebGL is available, otherwise the flat Leaflet map. */
export function MasjidMap(props: MasjidMapProps) {
  if (!webglSupported()) return <LeafletMap {...props} />;
  return (
    <MapErrorBoundary fallback={<LeafletMap {...props} />}>
      <MapLibreMap {...props} />
    </MapErrorBoundary>
  );
}
