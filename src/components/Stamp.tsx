import { memo } from 'react';
import Svg, { Circle, ClipPath, Defs, G, Path, Polyline, Text as SvgText, TextPath } from 'react-native-svg';

import { tr, useLang } from '@/lib/i18n';
import { buildingPaths, crescentAt, dots, outerPath, SLOTS, star, stampDesign, zigzag } from '@/lib/stampDesign';

type Props = {
  masjidId: string;
  name: string;
  prayer?: string;
  date?: string; // already formatted
  at?: string; // when the check-in happened: sets the colours
  size?: number;
};

/** A masjid's own passport stamp, drawn from its id. */
export const Stamp = memo(function Stamp({ masjidId, name, prayer, date, at, size = 120 }: Props) {
  useLang();
  const d = stampDesign(masjidId, prayer, at);
  const id = `s${masjidId.replace(/[^a-z0-9]/gi, '')}${prayer ?? ''}${at ?? ''}`.replace(/[^a-z0-9]/gi, '');
  const title = name.replace(/^(Masjid|Surau)\s+/i, '').toUpperCase();
  const short = title.length > 22 ? title.slice(0, 21) + '…' : title;
  const kind = /^surau/i.test(name) ? 'SURAU' : 'MASJID';
  const { body, cut } = buildingPaths(d);
  const [cx, cy] = crescentAt(d);
  const outer = outerPath(d.shape);
  const ring = 84;

  return (
    <Svg width={size} height={size} viewBox="0 0 200 200" style={{ transform: [{ rotate: `${d.tilt}deg` }] }}>
      <Defs>
        <ClipPath id={`${id}clip`}>
          <Path d={outer} />
        </ClipPath>
        {/* Arc for the name across the top, and for the kind across the bottom */}
        <Path id={`${id}top`} d="M30 100 A70 70 0 0 1 170 100" />
        <Path id={`${id}bot`} d="M24 100 A76 76 0 0 0 176 100" />
      </Defs>

      <Path d={outer} fill={d.paper} />
      <G clipPath={`url(#${id}clip)`}>
        {d.pattern &&
          [0, 1, 2, 3, 4].flatMap((row) =>
            [0, 1, 2, 3, 4].map((col) => (
              <Path key={`${row}-${col}`} d={star(20 + col * 40 + (row % 2) * 20, 20 + row * 40, 9)} fill={d.ink} opacity={0.06} />
            )),
          )}
      </G>
      <Path d={outer} fill="none" stroke={d.ink} strokeWidth={4} />
      {d.accent === 'jumaat' && <Path d={outer} fill="none" stroke="#C9A227" strokeWidth={2} strokeDasharray="1 3" transform="translate(100 100) scale(0.93) translate(-100 -100)" />}
      {d.accent === 'terawih' &&
        [[46, 70], [156, 66], [62, 120], [142, 118], [100, 48]].map(([x, y], i) => (
          <Path key={i} d={star(x, y, 3.2)} fill="#E2C15A" opacity={0.9} />
        ))}

      {d.border === 'dots' && dots(ring).map(([x, y], i) => <Circle key={i} cx={x} cy={y} r={1.8} fill={d.ink} />)}
      {d.border === 'dash' && <Circle cx={100} cy={100} r={ring} fill="none" stroke={d.ink} strokeWidth={2} strokeDasharray="6 4" />}
      {d.border === 'double' && (
        <>
          <Circle cx={100} cy={100} r={ring + 2} fill="none" stroke={d.ink} strokeWidth={1.5} />
          <Circle cx={100} cy={100} r={ring - 3} fill="none" stroke={d.ink} strokeWidth={1} />
        </>
      )}
      {d.border === 'zigzag' && <Polyline points={zigzag(ring)} fill="none" stroke={d.ink} strokeWidth={1.4} />}

      <SvgText fill={d.ink} fontSize={short.length > 16 ? 9.5 : 11} fontWeight="800" letterSpacing={1.2}>
        <TextPath href={`#${id}top`} startOffset="50%" textAnchor="middle">{short}</TextPath>
      </SvgText>
      <SvgText fill={d.ink} fontSize={7.5} fontWeight="700" letterSpacing={3}>
        <TextPath href={`#${id}bot`} startOffset="50%" textAnchor="middle">{`★ ${kind} ★`}</TextPath>
      </SvgText>

      <Path d={body} fill={d.ink} />
      <Path d={cut} fill={d.paper} />
      {d.crescent && (
        <>
          <Circle cx={cx} cy={cy} r={6} fill={d.ink} />
          <Circle cx={cx + 2.6} cy={cy - 1.4} r={5} fill={d.paper} />
        </>
      )}
      <Path d="M58 136 H142" stroke={d.ink} strokeWidth={1.5} />

      {!!date && (
        <SvgText x={100} y={150} fill={d.ink} fontSize={9} fontWeight="700" textAnchor="middle">{date}</SvgText>
      )}
      <SvgText x={100} y={date ? 160 : 152} fill={d.ink} fontSize={7.5} textAnchor="middle" opacity={0.8}>
        {`${tr(d.edition ?? SLOTS[d.slot].name).toUpperCase()} · ${d.serial}`}
      </SvgText>
    </Svg>
  );
});
