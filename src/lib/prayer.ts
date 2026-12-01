import { CalculationMethod, Coordinates, PrayerTimes } from 'adhan';
import type { CalculationParameters } from 'adhan';

// Each country follows its own authority's method. Malaysia is tuned to JAKIM e-Solat
// (Subuh 18°, plus JAKIM's ~1 minute margin; checked against e-Solat for KL, Kota Bharu
// and Johor Bahru: within 1 minute, except Isyak in Kelantan, a few minutes later).
const BY_COUNTRY: Record<string, () => CalculationParameters> = {
  SG: CalculationMethod.Singapore, BN: CalculationMethod.Singapore, ID: CalculationMethod.Singapore,
  SA: CalculationMethod.UmmAlQura, YE: CalculationMethod.UmmAlQura,
  AE: CalculationMethod.Dubai, OM: CalculationMethod.Dubai,
  KW: CalculationMethod.Kuwait, QA: CalculationMethod.Qatar, BH: CalculationMethod.Qatar,
  TR: CalculationMethod.Turkey, IR: CalculationMethod.Tehran,
  EG: CalculationMethod.Egyptian, SD: CalculationMethod.Egyptian, LY: CalculationMethod.Egyptian, SY: CalculationMethod.Egyptian, LB: CalculationMethod.Egyptian, JO: CalculationMethod.Egyptian, IQ: CalculationMethod.Egyptian, PS: CalculationMethod.Egyptian,
  PK: CalculationMethod.Karachi, IN: CalculationMethod.Karachi, BD: CalculationMethod.Karachi, AF: CalculationMethod.Karachi,
  US: CalculationMethod.NorthAmerica, CA: CalculationMethod.NorthAmerica,
  GB: CalculationMethod.MoonsightingCommittee, IE: CalculationMethod.MoonsightingCommittee,
};

function params(countryCode?: string | null): CalculationParameters {
  const cc = (countryCode ?? 'MY').toUpperCase();
  if (cc === 'MY') {
    const p = CalculationMethod.Singapore();
    p.fajrAngle = 18;
    p.adjustments.fajr = 1;
    p.adjustments.dhuhr = 1;
    p.adjustments.asr = 1;
    p.adjustments.maghrib = 1;
    p.adjustments.isha = 1;
    return p;
  }
  return (BY_COUNTRY[cc] ?? CalculationMethod.MuslimWorldLeague)();
}

const LABELS: Record<string, string> = {
  fajr: 'Subuh',
  dhuhr: 'Zohor',
  asr: 'Asar',
  maghrib: 'Maghrib',
  isha: 'Isyak',
};

export type NextPrayer = { name: string; time: Date };

export function getNextPrayer(latitude: number, longitude: number, now = new Date(), countryCode?: string | null): NextPrayer {
  const coords = new Coordinates(latitude, longitude);
  const today = new PrayerTimes(coords, now, params(countryCode));

  const order = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'] as const;
  for (const key of order) {
    const time = today[key];
    if (time > now) {
      const isFriday = now.getDay() === 5;
      const name = key === 'dhuhr' && isFriday ? 'Jumaat' : LABELS[key];
      return { name, time };
    }
  }

  // After Isyak: next is tomorrow's Subuh.
  const tomorrow = new Date(now);
  tomorrow.setDate(now.getDate() + 1);
  const next = new PrayerTimes(coords, tomorrow, params(countryCode));
  return { name: 'Subuh', time: next.fajr };
}

export function formatTime(d: Date): string {
  return d.toLocaleTimeString('en-MY', { hour: 'numeric', minute: '2-digit' });
}

export type DayTime = { key: string; name: string; time: Date };

/** All of today's times, for the expandable prayer panel. */
export function getTodayTimes(latitude: number, longitude: number, now = new Date(), countryCode?: string | null): DayTime[] {
  const t = new PrayerTimes(new Coordinates(latitude, longitude), now, params(countryCode));
  const friday = now.getDay() === 5;
  return [
    { key: 'fajr', name: 'Subuh', time: t.fajr },
    { key: 'sunrise', name: 'Syuruk', time: t.sunrise },
    { key: 'dhuhr', name: friday ? 'Jumaat' : 'Zohor', time: t.dhuhr },
    { key: 'asr', name: 'Asar', time: t.asr },
    { key: 'maghrib', name: 'Maghrib', time: t.maghrib },
    { key: 'isha', name: 'Isyak', time: t.isha },
  ];
}

const KAABA = { latitude: 21.422487, longitude: 39.826206 };

/** Qibla bearing in degrees from true north (great-circle direction to the Kaabah). */
export function qiblaBearing(latitude: number, longitude: number): number {
  const r = Math.PI / 180;
  const f1 = latitude * r;
  const f2 = KAABA.latitude * r;
  const dl = (KAABA.longitude - longitude) * r;
  const y = Math.sin(dl);
  const x = Math.cos(f1) * Math.tan(f2) - Math.sin(f1) * Math.cos(dl);
  return (Math.atan2(y, x) / r + 360) % 360;
}
