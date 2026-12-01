// Malaysia's 13 states and 3 federal territories, and one spelling for each.

export const STATES = [
  'Johor', 'Kedah', 'Kelantan', 'Melaka', 'Negeri Sembilan', 'Pahang', 'Perak', 'Perlis',
  'Pulau Pinang', 'Sabah', 'Sarawak', 'Selangor', 'Terengganu',
  'Kuala Lumpur', 'Putrajaya', 'Labuan',
];

// Geocoders spell some states differently; map them to one name.
export function normaliseState(s: string | null): string | null {
  if (!s) return null;
  const x = s.toLowerCase();
  if (x.includes('kuala lumpur')) return 'Kuala Lumpur';
  if (x.includes('putrajaya')) return 'Putrajaya';
  if (x.includes('labuan')) return 'Labuan';
  if (x.includes('penang') || x.includes('pinang')) return 'Pulau Pinang';
  if (x.includes('malacca') || x.includes('melaka')) return 'Melaka';
  if (x.includes('negeri') || x.includes('negri')) return 'Negeri Sembilan';
  return STATES.find((st) => x.includes(st.toLowerCase())) ?? s;
}
