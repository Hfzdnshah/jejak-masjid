export type Masjid = {
  id: string; // OpenStreetMap id, e.g. "node/123"
  name: string;
  kind: 'masjid' | 'surau';
  latitude: number;
  longitude: number;
};

export type PrayerName =
  | 'Subuh'
  | 'Zohor'
  | 'Asar'
  | 'Maghrib'
  | 'Isyak'
  | 'Jumaat'
  | 'Terawih';

export const PRAYERS: PrayerName[] = [
  'Subuh',
  'Zohor',
  'Asar',
  'Maghrib',
  'Isyak',
  'Jumaat',
  'Terawih',
];

export const TAGS = [
  'Parking',
  'Clean wudhu area',
  "Women's section",
  'Clean toilets',
  'Open outside prayer times',
  'Wheelchair access',
  'Air-conditioned',
  'Near highway exit',
] as const;

export type Tag = (typeof TAGS)[number];

export type Visit = {
  id: string;
  masjidId: string;
  masjidName: string;
  state: string | null; // e.g. "Selangor", from reverse geocoding
  country?: string | null; // e.g. "Malaysia"
  countryCode?: string | null; // e.g. "MY"
  prayer: PrayerName;
  photoUri: string | null;
  photoW?: number; // natural size, for the Explore grid
  photoH?: number;
  note: string;
  tags: Tag[];
  createdAt: string; // ISO date
  share?: boolean; // post to the community wall
  cloudId?: string | null; // id on the server once uploaded
  cloudPath?: string | null; // photo path on the server
};
