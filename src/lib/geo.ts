// Distance and direction between two points, for the proximity check-in gate
// and the nearby radar. Pure functions, no dependencies.

export type Coords = { latitude: number; longitude: number };

/** Great-circle distance in metres (Haversine). */
export function haversine(a: Coords, b: Coords): number {
  const R = 6371000; // Earth radius, metres
  const dLat = ((b.latitude - a.latitude) * Math.PI) / 180;
  const dLon = ((b.longitude - a.longitude) * Math.PI) / 180;
  const lat1 = (a.latitude * Math.PI) / 180;
  const lat2 = (b.latitude * Math.PI) / 180;
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

const COMPASS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'] as const;
export type Compass = (typeof COMPASS)[number];

/** Initial bearing from a to b, in degrees clockwise from north (0–360). */
export function bearing(a: Coords, b: Coords): number {
  const lat1 = (a.latitude * Math.PI) / 180;
  const lat2 = (b.latitude * Math.PI) / 180;
  const dLon = ((b.longitude - a.longitude) * Math.PI) / 180;
  const y = Math.sin(dLon) * Math.cos(lat2);
  const x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLon);
  return (((Math.atan2(y, x) * 180) / Math.PI) + 360) % 360;
}

/** Bearing in degrees to one of 8 compass points. */
export function compass(deg: number): Compass {
  return COMPASS[Math.round(deg / 45) % 8];
}

const ARROWS: Record<Compass, string> = {
  N: '↑', NE: '↗', E: '→', SE: '↘', S: '↓', SW: '↙', W: '←', NW: '↖',
};
export const compassArrow = (c: Compass) => ARROWS[c];

/** "45 m", "120 m", "1.3 km", "18 km". */
export function formatDistance(metres: number): string {
  if (metres < 1000) return `${Math.round(metres)} m`;
  if (metres < 10000) return `${(metres / 1000).toFixed(1)} km`;
  return `${Math.round(metres / 1000)} km`;
}
