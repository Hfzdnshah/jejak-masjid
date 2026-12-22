import Svg, { Circle, Path } from 'react-native-svg';

import { theme } from '@/lib/store';

/** The blank space in the passport where a stamp has not landed yet. */
export function EmptyStamp({ size }: { size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 200 200" fill="none" aria-hidden>
      <Circle cx={100} cy={100} r={90} stroke={theme.slot} strokeWidth={3} strokeDasharray="7 8" />
      <Path d="M60 136H140M68 136V112H132V136M68 112C68 90 90 86 100 66C110 86 132 90 132 112M100 66V54" stroke={theme.slot} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}
