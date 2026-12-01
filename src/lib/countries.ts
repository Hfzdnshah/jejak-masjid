/** 'MY' -> 🇲🇾 */
export function flag(code?: string | null): string {
  if (!code || !/^[A-Za-z]{2}$/.test(code)) return '🏳️';
  return String.fromCodePoint(...code.toUpperCase().split('').map((c) => 0x1f1e6 + c.charCodeAt(0) - 65));
}

/** Distinct countries in a list of check-ins, most visited first. */
export function countriesOf<T extends { countryCode?: string | null; country?: string | null }>(items: T[]) {
  const by = new Map<string, { code: string; name: string; n: number }>();
  for (const v of items) {
    if (!v.countryCode) continue;
    const cur = by.get(v.countryCode);
    by.set(v.countryCode, { code: v.countryCode, name: v.country ?? v.countryCode, n: (cur?.n ?? 0) + 1 });
  }
  return [...by.values()].sort((a, b) => b.n - a.n);
}
