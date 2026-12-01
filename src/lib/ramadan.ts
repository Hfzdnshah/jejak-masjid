import type { Visit } from './types';

// Ramadan 1448 is expected to start on Monday 8 February 2027 in Malaysia,
// so the first terawih is the evening of 7 February. Update this date after
// the official moon-sighting announcement (push it with `eas update`, no new build needed).
export const RAMADAN_FIRST_DAY = '2027-02-08';
export const RAMADAN_NIGHTS = 30;

function localDayNumber(d: Date): number {
  return Math.floor(
    Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86_400_000,
  );
}

/** Which terawih night (1–30) a check-in belongs to, or null if outside Ramadan. */
export function terawihNight(createdAt: string): number | null {
  const d = new Date(createdAt);
  // A check-in after midnight but before Subuh still counts as the previous evening.
  if (d.getHours() < 5) d.setDate(d.getDate() - 1);

  const [y, m, day] = RAMADAN_FIRST_DAY.split('-').map(Number);
  const firstEvening = new Date(y, m - 1, day - 1);
  const night = localDayNumber(d) - localDayNumber(firstEvening) + 1;
  return night >= 1 && night <= RAMADAN_NIGHTS ? night : null;
}

export function nightDate(night: number): Date {
  const [y, m, day] = RAMADAN_FIRST_DAY.split('-').map(Number);
  return new Date(y, m - 1, day - 2 + night);
}

/** Terawih check-ins grouped by night. */
export function terawihByNight(visits: Visit[]): Map<number, Visit[]> {
  const out = new Map<number, Visit[]>();
  for (const v of visits) {
    if (v.prayer !== 'Terawih') continue;
    const n = terawihNight(v.createdAt);
    if (n == null) continue;
    out.set(n, [...(out.get(n) ?? []), v]);
  }
  return out;
}

/** Show Ramadan mode from a month before until a few days after Raya. */
export function isRamadanSeason(now = new Date()): boolean {
  const d = daysUntilRamadan(now);
  return d <= 30 && d >= -(RAMADAN_NIGHTS + 3);
}

export function daysUntilRamadan(now = new Date()): number {
  const [y, m, day] = RAMADAN_FIRST_DAY.split('-').map(Number);
  return localDayNumber(new Date(y, m - 1, day - 1)) - localDayNumber(now);
}
