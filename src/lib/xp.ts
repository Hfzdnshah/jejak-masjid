// The game layer: experience points, trainer levels and Islamic-themed ranks.
// XP is derived from the check-in history, so there is one source of truth
// (the visits already saved on the phone) and the total can always be recomputed.

import type { Pair } from './i18n';
import { normaliseState } from './states';
import type { Visit } from './types';

export const XP = {
  claim: 100, // every stamp claimed
  firstVisit: 500, // first time at this masjid
  jumaat: 200, // a Friday Jumaat check-in
  subuh: 150, // a Subuh check-in
  newState: 300, // first masjid in a new Malaysian state
  newCountry: 1000, // first masjid in a new country
} as const;

export type XpBreakdown = {
  claim: number;
  firstVisit: number;
  jumaat: number;
  subuh: number;
  newState: number;
  newCountry: number;
  total: number;
};

export type Rank = { name: Pair; min: number };

// Rising, themed ranks. A traveller on a journey through the world's masjids.
export const RANKS: Rank[] = [
  { name: ['Traveller', 'Musafir'], min: 0 },
  { name: ['Wanderer', 'Perantau'], min: 1000 },
  { name: ['Explorer', 'Penjelajah'], min: 3000 },
  { name: ['Voyager', 'Pengembara'], min: 6000 },
  { name: ['Pioneer', 'Perintis'], min: 12000 },
  { name: ['Pathfinder', 'Pemandu Arah'], min: 20000 },
  { name: ['Trailkeeper', 'Penjaga Jejak'], min: 32000 },
  { name: ['Trail Imam', 'Imam Jejak'], min: 50000 },
];

export type GameStats = {
  xp: number;
  level: number; // 1–8, the rank tier
  rank: Rank;
  nextRank: Rank | null;
  into: number; // XP earned inside the current rank
  span: number; // XP width of the current rank (0 at the top rank)
  masjidCount: number; // unique masjids collected
  countriesCount: number; // unique countries
};

/** Rank tier (1-based) and rank for a given total XP. */
export function rankFor(xp: number): { level: number; rank: Rank; nextRank: Rank | null } {
  let i = 0;
  for (let k = 0; k < RANKS.length; k++) if (xp >= RANKS[k].min) i = k;
  return { level: i + 1, rank: RANKS[i], nextRank: RANKS[i + 1] ?? null };
}

/** XP a single visit earned, given what had already been seen before it. */
export function visitXp(
  v: Visit,
  seen: { masjids: Set<string>; states: Set<string>; countries: Set<string> },
): XpBreakdown {
  const state = normaliseState(v.state);
  const b: XpBreakdown = {
    claim: XP.claim,
    firstVisit: seen.masjids.has(v.masjidId) ? 0 : XP.firstVisit,
    jumaat: v.prayer === 'Jumaat' ? XP.jumaat : 0,
    subuh: v.prayer === 'Subuh' ? XP.subuh : 0,
    newState: state && !seen.states.has(state) ? XP.newState : 0,
    newCountry: v.countryCode && !seen.countries.has(v.countryCode) ? XP.newCountry : 0,
    total: 0,
  };
  b.total = b.claim + b.firstVisit + b.jumaat + b.subuh + b.newState + b.newCountry;
  return b;
}

/** Everything the game layer shows, recomputed from the full visit history. */
export function statsFromVisits(visits: Visit[]): GameStats {
  const seen = { masjids: new Set<string>(), states: new Set<string>(), countries: new Set<string>() };
  let xp = 0;
  // Oldest first, so "first visit / new state / new country" bonuses land once, in order.
  [...visits]
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
    .forEach((v) => {
      xp += visitXp(v, seen).total;
      seen.masjids.add(v.masjidId);
      const state = normaliseState(v.state);
      if (state) seen.states.add(state);
      if (v.countryCode) seen.countries.add(v.countryCode);
    });
  const { level, rank, nextRank } = rankFor(xp);
  return {
    xp,
    level,
    rank,
    nextRank,
    into: xp - rank.min,
    span: nextRank ? nextRank.min - rank.min : 0,
    masjidCount: seen.masjids.size,
    countriesCount: seen.countries.size,
  };
}

/** The XP the most recent check-in earned, for the stamp-reveal screen. */
export function lastVisitXp(visits: Visit[]): XpBreakdown | null {
  if (visits.length === 0) return null;
  const sorted = [...visits].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const last = sorted[sorted.length - 1];
  const seen = { masjids: new Set<string>(), states: new Set<string>(), countries: new Set<string>() };
  for (let i = 0; i < sorted.length - 1; i++) {
    const v = sorted[i];
    seen.masjids.add(v.masjidId);
    const state = normaliseState(v.state);
    if (state) seen.states.add(state);
    if (v.countryCode) seen.countries.add(v.countryCode);
  }
  return visitXp(last, seen);
}
