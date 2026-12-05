// Streaks and the daily bonus, like Pokémon Go's daily catch streak — kept
// respectful here: it rewards coming back to the masjid, Jumaat and Subuh.
// All derived from the saved visits, recomputed on demand.

import type { Visit } from './types';

/** Local-midnight day index (days since the epoch, in the device's timezone). */
const dayNum = (iso: string): number => {
  const d = new Date(iso);
  d.setHours(0, 0, 0, 0);
  return Math.floor(d.getTime() / 86400000);
};

const today = () => dayNum(new Date().toISOString());

/**
 * Longest and current run over a set of day indices, spaced `step` apart
 * (1 = daily, 7 = weekly). The current run is "alive" only if the most recent
 * entry is within one step of today, otherwise it has lapsed and reads 0.
 */
function run(days: number[], step: number): { longest: number; current: number } {
  if (days.length === 0) return { longest: 0, current: 0 };
  const uniq = [...new Set(days)].sort((a, b) => a - b);
  let longest = 1;
  let r = 1;
  for (let i = 1; i < uniq.length; i++) {
    r = uniq[i] - uniq[i - 1] === step ? r + 1 : 1;
    if (r > longest) longest = r;
  }
  const last = uniq[uniq.length - 1];
  let current = 0;
  if (today() - last <= step) {
    current = 1;
    for (let i = uniq.length - 1; i > 0; i--) {
      if (uniq[i] - uniq[i - 1] === step) current++;
      else break;
    }
  }
  return { longest, current };
}

export type Streaks = {
  daily: number;
  dailyLongest: number;
  jumaat: number;
  jumaatLongest: number;
  subuh: number;
  subuhLongest: number;
  longest: number; // headline "longest streak" (consecutive days), for the leaderboard
};

export function streaksFromVisits(visits: Visit[]): Streaks {
  const allDays = visits.map((v) => dayNum(v.createdAt));
  const jumaatDays = visits.filter((v) => v.prayer === 'Jumaat').map((v) => dayNum(v.createdAt));
  const subuhDays = visits.filter((v) => v.prayer === 'Subuh').map((v) => dayNum(v.createdAt));

  const daily = run(allDays, 1);
  const jumaat = run(jumaatDays, 7);
  const subuh = run(subuhDays, 1);

  return {
    daily: daily.current,
    dailyLongest: daily.longest,
    jumaat: jumaat.current,
    jumaatLongest: jumaat.longest,
    subuh: subuh.current,
    subuhLongest: subuh.longest,
    longest: daily.longest,
  };
}

/** Flat daily bonus XP that grows with the streak, capped at 7 days. */
export function dailyBonus(streak: number): number {
  return Math.min(Math.max(streak, 0), 7) * 20;
}
