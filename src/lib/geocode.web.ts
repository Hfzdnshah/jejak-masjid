import type { Place } from './geocode';

// Browsers have no built-in reverse geocoder, so the web uses OpenStreetMap's
// free Nominatim service (light use only: one lookup per check-in or app start).
export async function reversePlace(latitude: number, longitude: number): Promise<Place> {
  const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=8&accept-language=en&lat=${latitude}&lon=${longitude}`;
  const res = await fetch(url, { headers: { Accept: 'application/json' } });
  if (!res.ok) throw new Error(`Reverse geocode failed (${res.status})`);
  const j = (await res.json()) as { address?: { state?: string; region?: string; city?: string; country?: string; country_code?: string } };
  const a = j.address ?? {};
  return { region: a.state ?? a.region ?? a.city ?? null, country: a.country ?? null, countryCode: a.country_code?.toUpperCase() ?? null };
}
