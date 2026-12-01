// Every masjid gets its own stamp. Its shape, border, dome, minarets and pattern
// come from the masjid's id, so the same masjid always has the same design for
// every user. Its colours come from the time of day of the check-in: dawn,
// morning, midday, afternoon, dusk or night. Jumaat and Terawih check-ins add
// a special edition mark.

import type { Pair } from './i18n';

export type Shape = 'circle' | 'scallop' | 'octagon' | 'star8' | 'arch';
export type Border = 'dots' | 'dash' | 'double' | 'zigzag';
export type Dome = 'onion' | 'round' | 'triple';

export type StampDesign = {
  shape: Shape;
  border: Border;
  dome: Dome;
  minarets: 0 | 1 | 2 | 4;
  crescent: boolean;
  pattern: boolean; // faint eight-point star pattern behind the dome
  ink: string;
  paper: string;
  tilt: number; // degrees
  serial: string; // "No. 047"
  edition: Pair | null;
  slot: TimeSlot;
  accent: 'jumaat' | 'terawih' | null; // extra gold ring, or stars
};

export type TimeSlot = 'dawn' | 'morning' | 'midday' | 'afternoon' | 'dusk' | 'night';

/** Colours for each time of day: [ink, paper], and its name. */
export const SLOTS: Record<TimeSlot, { ink: string; paper: string; name: Pair }> = {
  dawn: { ink: '#6B3FA0', paper: '#F3ECFB', name: ['Dawn', 'Fajar'] }, // violet sky before sunrise
  morning: { ink: '#1F5FAF', paper: '#E6F0FB', name: ['Morning', 'Pagi'] }, // clear blue
  midday: { ink: '#C77700', paper: '#FFF3D1', name: ['Midday', 'Tengah hari'] }, // sun yellow-orange
  afternoon: { ink: '#C2491D', paper: '#FDEBDD', name: ['Afternoon', 'Petang'] }, // warm orange
  dusk: { ink: '#A3275B', paper: '#FBE6EF', name: ['Dusk', 'Senja'] }, // magenta sunset
  night: { ink: '#E2C15A', paper: '#14213D', name: ['Night', 'Malam'] }, // gold on midnight blue
};

/** "You usually come …" for each time of day. */
export const USUAL: Record<TimeSlot, Pair> = {
  dawn: ['You usually come at dawn', 'Anda biasanya datang waktu fajar'],
  morning: ['You usually come in the morning', 'Anda biasanya datang waktu pagi'],
  midday: ['You usually come at midday', 'Anda biasanya datang waktu tengah hari'],
  afternoon: ['You usually come in the afternoon', 'Anda biasanya datang waktu petang'],
  dusk: ['You usually come at dusk', 'Anda biasanya datang waktu senja'],
  night: ['You usually come at night', 'Anda biasanya datang waktu malam'],
};

/** Which part of the day a check-in happened in (the phone's local time). */
export function timeSlot(at: Date): TimeSlot {
  const m = at.getHours() * 60 + at.getMinutes();
  if (m >= 4 * 60 + 30 && m < 7 * 60) return 'dawn';
  if (m >= 7 * 60 && m < 11 * 60) return 'morning';
  if (m >= 11 * 60 && m < 15 * 60) return 'midday';
  if (m >= 15 * 60 && m < 18 * 60 + 30) return 'afternoon';
  if (m >= 18 * 60 + 30 && m < 20 * 60) return 'dusk';
  return 'night';
}

const SHAPES: Shape[] = ['circle', 'scallop', 'octagon', 'star8', 'arch'];
const BORDERS: Border[] = ['dots', 'dash', 'double', 'zigzag'];
const DOMES: Dome[] = ['onion', 'round', 'triple'];
const MINARETS: StampDesign['minarets'][] = [0, 1, 2, 2, 4];

/** FNV-1a: a stable number from any text. */
export function hash(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** Small seeded random generator, so a seed always gives the same sequence. */
function rng(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const pick = <T,>(r: () => number, list: T[]) => list[Math.floor(r() * list.length)];

export function stampDesign(masjidId: string, prayer?: string, at?: string | Date): StampDesign {
  const seed = hash(masjidId);
  const r = rng(seed);
  const slot = timeSlot(at ? new Date(at) : new Date());
  const { ink, paper } = SLOTS[slot];
  const design: StampDesign = {
    shape: pick(r, SHAPES),
    border: pick(r, BORDERS),
    dome: pick(r, DOMES),
    minarets: pick(r, MINARETS),
    crescent: r() > 0.35,
    pattern: r() > 0.5,
    ink,
    paper,
    tilt: Math.round((r() * 2 - 1) * 7),
    serial: `No. ${String((seed % 999) + 1).padStart(3, '0')}`,
    edition: null,
    slot,
    accent: null,
  };
  if (prayer === 'Jumaat') return { ...design, edition: ['Friday edition', 'Edisi Jumaat'], accent: 'jumaat' };
  if (prayer === 'Terawih') return { ...design, edition: ['Ramadan edition', 'Edisi Ramadan'], accent: 'terawih' };
  return design;
}

// ---------- geometry (200 × 200 box, centre 100,100) ----------

const C = 100;
const pt = (r: number, deg: number) => {
  const a = ((deg - 90) * Math.PI) / 180;
  return [C + r * Math.cos(a), C + r * Math.sin(a)] as const;
};
const poly = (points: (readonly [number, number])[]) =>
  'M' + points.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(' L') + ' Z';

export function outerPath(shape: Shape): string {
  switch (shape) {
    case 'circle':
      return `M${C} 6 a94 94 0 1 1 -0.01 0 Z`;
    case 'scallop': {
      const n = 18, R = 88, bump = 10;
      let d = '';
      for (let i = 0; i < n; i++) {
        const [x1, y1] = pt(R, (i * 360) / n);
        const [x2, y2] = pt(R, ((i + 1) * 360) / n);
        d += `${i ? '' : `M${x1.toFixed(1)} ${y1.toFixed(1)} `}A${bump} ${bump} 0 0 1 ${x2.toFixed(1)} ${y2.toFixed(1)} `;
      }
      return d + 'Z';
    }
    case 'octagon':
      return poly(Array.from({ length: 8 }, (_, i) => pt(96, i * 45 + 22.5)));
    case 'star8':
      // Rub el hizb: two overlapping squares, traced as one sixteen-point outline.
      return poly(Array.from({ length: 16 }, (_, i) => pt(i % 2 ? 80 : 98, i * 22.5)));
    case 'arch':
      return 'M24 192 V96 Q24 34 100 8 Q176 34 176 96 V192 Z';
  }
}

/** Points for the zigzag border ring. */
export function zigzag(r: number): string {
  return Array.from({ length: 49 }, (_, i) => pt(i % 2 ? r - 4 : r + 4, i * 7.5))
    .map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`)
    .join(' ');
}

export function dots(r: number, n = 36): (readonly [number, number])[] {
  return Array.from({ length: n }, (_, i) => pt(r, (i * 360) / n));
}

/** Eight-point star centred at x,y with radius s (for the background pattern). */
export function star(x: number, y: number, s: number): string {
  return poly(Array.from({ length: 16 }, (_, i) => {
    const a = ((i * 22.5 - 90) * Math.PI) / 180;
    const rr = i % 2 ? s * 0.62 : s;
    return [x + rr * Math.cos(a), y + rr * Math.sin(a)] as const;
  }));
}

/** The masjid drawing in the middle: dome(s), minarets, crescent. */
export function buildingPaths(d: StampDesign): { body: string; cut: string } {
  const base = 132; // ground line
  let body = `M64 ${base} H136 V${base - 22} H64 Z`; // prayer hall
  if (d.dome === 'onion') body += ` M74 ${base - 22} C74 ${base - 44} 92 ${base - 50} 100 ${base - 66} C108 ${base - 50} 126 ${base - 44} 126 ${base - 22} Z`;
  if (d.dome === 'round') body += ` M72 ${base - 22} A28 28 0 0 1 128 ${base - 22} Z`;
  if (d.dome === 'triple')
    body += ` M80 ${base - 22} A20 20 0 0 1 120 ${base - 22} Z M62 ${base - 22} A11 11 0 0 1 84 ${base - 22} Z M116 ${base - 22} A11 11 0 0 1 138 ${base - 22} Z`;
  const top = d.dome === 'onion' ? base - 66 : d.dome === 'round' ? base - 50 : base - 42;
  body += ` M98.5 ${top - 12} H101.5 V${top + 2} H98.5 Z`; // finial

  const minaret = (x: number, h: number) =>
    ` M${x - 4} ${base} V${base - h} H${x + 4} V${base} Z M${x - 6} ${base - h} L${x} ${base - h - 12} L${x + 6} ${base - h} Z`;
  if (d.minarets === 1) body += minaret(48, 60);
  if (d.minarets >= 2) body += minaret(48, 60) + minaret(152, 60);
  if (d.minarets === 4) body += minaret(36, 44) + minaret(164, 44);

  // Arched door and windows are cut out of the hall.
  const cut = `M95 ${base} V${base - 10} A5 5 0 0 1 105 ${base - 10} V${base} Z M76 ${base - 6} V${base - 13} A3 3 0 0 1 82 ${base - 13} V${base - 6} Z M118 ${base - 6} V${base - 13} A3 3 0 0 1 124 ${base - 13} V${base - 6} Z`;
  return { body, cut };
}

export function crescentAt(d: StampDesign): [number, number] {
  const base = 132;
  const top = d.dome === 'onion' ? base - 66 : d.dome === 'round' ? base - 50 : base - 42;
  return [100, top - 18];
}
