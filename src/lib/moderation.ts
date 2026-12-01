import type { Pair } from './i18n';

// Blocks the most obvious abuse before a caption is posted. Reports and auto-hiding
// (3 reports) on the server catch the rest. Add words as you see them in reports.
const BLOCKED = ['fuck', 'shit', 'bitch', 'cunt', 'pukimak', 'puki', 'kimak', 'sundal', 'lancau', 'keparat', 'pantat'];

export function captionProblem(text: string): Pair | null {
  const t = text.toLowerCase();
  if (BLOCKED.some((w) => new RegExp(`(^|[^a-z])${w}([^a-z]|$)`).test(t))) {
    return ['This caption contains words that are not allowed.', 'Kapsyen ini mengandungi perkataan yang tidak dibenarkan.'];
  }
  if (/https?:\/\/|www\./.test(t)) return ['Links are not allowed in captions.', 'Pautan tidak dibenarkan dalam kapsyen.'];
  return null;
}

export const REPORT_REASONS: Pair[] = [
  ['Not a masjid or surau photo', 'Bukan gambar masjid atau surau'],
  ['Offensive content', 'Kandungan tidak sopan'],
  ['Spam or advertising', 'Spam atau iklan'],
  ['Photo of people without permission', 'Gambar orang tanpa izin'],
  ['Something else', 'Lain-lain'],
];
