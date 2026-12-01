import * as Location from 'expo-location';

export type Place = { region: string | null; country: string | null; countryCode: string | null };

/** State/region and country for a point. The web uses geocode.web.ts. */
export async function reversePlace(latitude: number, longitude: number): Promise<Place> {
  const [p] = await Location.reverseGeocodeAsync({ latitude, longitude });
  return { region: p?.region ?? null, country: p?.country ?? null, countryCode: p?.isoCountryCode?.toUpperCase() ?? null };
}
