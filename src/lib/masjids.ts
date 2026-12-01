import type { Masjid } from './types';

// Free masjid data from OpenStreetMap via the Overpass API.
// No API key and no per-request fees. Results are cached by the store.
// Public Overpass servers, tried in order: the main one is often busy (502/504).
const OVERPASS_URLS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
  'https://overpass.private.coffee/api/interpreter',
];

type OverpassElement = {
  type: 'node' | 'way' | 'relation';
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
};

export async function fetchNearbyMasjids(
  latitude: number,
  longitude: number,
  radiusMeters = 5000,
): Promise<Masjid[]> {
  const around = `(around:${radiusMeters},${latitude},${longitude})`;
  const query = `
    [out:json][timeout:25];
    (
      nwr["amenity"="place_of_worship"]["religion"="muslim"]${around};
    );
    out center 150;
  `;

  let json: { elements: OverpassElement[] } | null = null;
  let lastError = 'Could not load masjids';
  for (const url of OVERPASS_URLS) {
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: `data=${encodeURIComponent(query)}`,
      });
      if (!res.ok) {
        lastError = `Could not load masjids (${res.status})`;
        continue;
      }
      json = (await res.json()) as { elements: OverpassElement[] };
      break;
    } catch {
      lastError = 'Could not load masjids (no connection)';
    }
  }
  if (!json) throw new Error(lastError);

  return json.elements
    .map((el): Masjid | null => {
      const lat = el.lat ?? el.center?.lat;
      const lon = el.lon ?? el.center?.lon;
      if (lat == null || lon == null) return null;
      const name = el.tags?.name ?? el.tags?.['name:ms'] ?? 'Masjid (unnamed)';
      const kind = /surau|musolla|musalla/i.test(name) ? 'surau' : 'masjid';
      return { id: `${el.type}/${el.id}`, name, kind, latitude: lat, longitude: lon };
    })
    .filter((m): m is Masjid => m !== null);
}

export function distanceKm(
  a: { latitude: number; longitude: number },
  b: { latitude: number; longitude: number },
): number {
  const R = 6371;
  const dLat = ((b.latitude - a.latitude) * Math.PI) / 180;
  const dLon = ((b.longitude - a.longitude) * Math.PI) / 180;
  const lat1 = (a.latitude * Math.PI) / 180;
  const lat2 = (b.latitude * Math.PI) / 180;
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
