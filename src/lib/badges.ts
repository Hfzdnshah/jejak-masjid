import type { Pair } from './i18n';
import type { Visit } from './types';

export type Badge = {
  id: string;
  title: Pair;
  hint: Pair; // how to earn it
  goal: number;
  progress: number;
};

function count(visits: Visit[], f: (v: Visit) => boolean) {
  return visits.filter(f).length;
}

/** Badges are worked out from check-ins every time, so nothing extra is stored. */
export function computeBadges(visits: Visit[]): Badge[] {
  const masjids = new Set(visits.map((v) => v.masjidId)).size;
  const states = new Set(visits.filter((v) => !v.countryCode || v.countryCode === 'MY').map((v) => v.state).filter(Boolean)).size;
  const countries = new Set(visits.map((v) => v.countryCode ?? (v.state ? 'MY' : null)).filter(Boolean)).size;
  const suraus = new Set(
    visits.filter((v) => /surau/i.test(v.masjidName)).map((v) => v.masjidId),
  ).size;

  const list: Omit<Badge, 'progress'>[] = [];
  const progress: Record<string, number> = {};
  const add = (id: string, title: Pair, hint: Pair, goal: number, value: number) => {
    list.push({ id, title, hint, goal });
    progress[id] = value;
  };

  add('first', ['First stamp', 'Cop pertama'], ['Check in at your first masjid', 'Daftar masuk di masjid pertama'], 1, masjids);
  add('explorer', ['Explorer', 'Pengembara'], ['Visit 5 different masjids', 'Lawati 5 masjid berbeza'], 5, masjids);
  add('musafir', ['True traveller', 'Musafir sejati'], ['Visit 25 different masjids', 'Lawati 25 masjid berbeza'], 25, masjids);
  add('states3', ['State crosser', 'Rentas negeri'], ['Collect masjids in 3 states', 'Kumpul masjid di 3 negeri'], 3, states);
  add('states16', ['All of Malaysia', 'Satu Malaysia'], ['Collect all 16 states and territories', 'Kumpul kesemua 16 negeri dan wilayah'], 16, states);
  add('hunter', ['Masjid hunter', 'Pemburu masjid'], ['Collect masjids in 3 countries', 'Kumpul masjid di 3 negara'], 3, countries);
  add('globe', ['Around the world', 'Keliling dunia'], ['Collect masjids in 10 countries', 'Kumpul masjid di 10 negara'], 10, countries);
  add('jumaat', ['Friday regular', 'Ahli Jumaat'], ['Check in for 4 Jumaat prayers', 'Daftar masuk 4 kali solat Jumaat'], 4, count(visits, (v) => v.prayer === 'Jumaat'));
  add('subuh', ['Subuh warrior', 'Pejuang Subuh'], ['Check in for Subuh 7 times', 'Daftar masuk Subuh 7 kali'], 7, count(visits, (v) => v.prayer === 'Subuh'));
  add('terawih', ['Ramadan nights', 'Malam-malam Ramadan'], ['Terawih on 10 nights', 'Terawih pada 10 malam'], 10, count(visits, (v) => v.prayer === 'Terawih'));
  add('surau', ['Surau hunter', 'Pemburu surau'], ['Visit 5 different suraus', 'Lawati 5 surau berbeza'], 5, suraus);

  return list.map((b) => ({ ...b, progress: Math.min(progress[b.id], b.goal) }));
}
