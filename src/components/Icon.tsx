import type { ColorValue } from 'react-native';
import Svg, { Path } from 'react-native-svg';

// One icon set for the whole app: 24-unit grid, one line weight, drawn in the text colour.
const PATHS = {
  masjid: 'M4 21V10M4 10a1.6 1.6 0 0 1 0-3 1.6 1.6 0 0 1 0 3M20 21V10M20 10a1.6 1.6 0 0 1 0-3 1.6 1.6 0 0 1 0 3M2.5 21h19M7 21v-6h10v6M7 15c0-3.5 3-4.5 5-7.5 2 3 5 4 5 7.500M12 7.500V4.500M10.5 21v-2.200a1.5 1.5 0 0 1 3 0V21',
  explore: 'M4 4h7v9H4zM13.5 4H20v5h-6.500zM13.5 11.500H20V20h-6.500zM4 15.500h7V20H4z',
  people: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7M2.5 20c0-3.600 2.900-6 6.5-6s6.5 2.400 6.5 6M16 4.500a3.5 3.5 0 0 1 0 6.200M18 14.600c2.2.8 3.5 2.800 3.5 5.400',
  photo: 'M4 5h16v14H4zM4 16l4.5-4.5 4 4 2.5-2.5 5 5M15.5 9.500h.01',
  passport: 'M6 3h12a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H6zM6 3v18M12.5 13.500a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7M10 17.500h5',
  compass: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18M15.5 8.500l-2 5-5 2 2-5z',
  camera: 'M4 8h3.500L9 5.500h6L16.5 8H20v11H4zM12 16.500a3.2 3.2 0 1 0 0-6.400 3.2 3.2 0 0 0 0 6.400',
  refresh: 'M20 12a8 8 0 1 1-2.400-5.700M20 4v4.500h-4.5',
  near: 'M12 21s-6.5-5.600-6.5-11a6.5 6.5 0 0 1 13 0c0 5.400-6.5 11-6.5 11M12 12.300a2.300 2.300 0 1 0 0-4.600 2.300 2.300 0 0 0 0 4.600',
  right: 'M9 5l7 7-7 7',
  down: 'M5 9l7 7 7-7',
  up: 'M5 15l7-7 7 7',
  check: 'M5 12.500l4.5 4.500L19 7.5',
  moon: 'M19.5 14.500A8 8 0 0 1 9.5 4.500a8 8 0 1 0 10 10',
  edit: 'M4 20h4L19 9l-4-4L4 16zM13 7l4 4',
  more: 'M5 12h.01M12 12h.01M19 12h.01',
  // The eight-pointed star (khatam) from the stamps.
  star: 'M12 2.500l2.800 2.700h4v4l2.7 2.800-2.7 2.800v4h-4L12 21.500l-2.800-2.700h-4v-4L2.5 12l2.7-2.800v-4h4z',
} as const;

export type IconName = keyof typeof PATHS;

/** Decorative by default: the text or label next to it says what it means. */
export function Icon({ name, size = 20, color, filled }: { name: IconName; size?: number; color: ColorValue; filled?: boolean }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden>
      <Path d={PATHS[name]} stroke={color} strokeWidth={name === 'more' ? 2.6 : 1.7} strokeLinecap="round" strokeLinejoin="round" fill={filled ? color : 'none'} />
    </Svg>
  );
}
