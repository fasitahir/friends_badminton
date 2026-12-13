import { View } from 'react-native';
import Svg, { Circle, Ellipse, G, Path, Text as SvgText } from 'react-native-svg';
import { useTheme } from '@/providers/ThemeProvider';

/**
 * Drawn awards: flat metal, one ring, no gradients, no emoji.
 * Rank 1 gold, 2 silver, 3 bronze.
 */
const METALS = {
  1: { disc: '#D9AE3E', ring: '#A9811F', ink: '#4A3508', label: 'Gold' },
  2: { disc: '#C3C9D0', ring: '#8E969F', ink: '#2F343A', label: 'Silver' },
  3: { disc: '#C9814A', ring: '#94572B', ink: '#3E2312', label: 'Bronze' },
} as const;

export type MedalRank = 1 | 2 | 3;

/** A medal on a short red ribbon, the rank struck into the disc. */
export function Medal({ rank, size = 22 }: { rank: MedalRank; size?: number }) {
  const { c } = useTheme();
  const m = METALS[rank];
  return (
    <View accessible accessibilityLabel={`${m.label} medal, rank ${rank}`} style={{ width: size, height: size * 1.32 }}>
      <Svg width={size} height={size * 1.32} viewBox="0 0 40 53">
        {/* Ribbon: two crossed straps */}
        <Path d="M9 0h9l6 17h-9z" fill={c.accent} />
        <Path d="M31 0h-9l-6 17h9z" fill={c.accentPressed} />
        {/* Disc */}
        <Circle cx={20} cy={33} r={18} fill={m.ring} />
        <Circle cx={20} cy={33} r={14.5} fill={m.disc} />
        <Circle cx={20} cy={33} r={11.5} fill="none" stroke={m.ring} strokeWidth={1.2} strokeDasharray="2 2.2" />
        <SvgText x={20} y={38.5} fontSize={15} fontWeight="700" fill={m.ink} textAnchor="middle">
          {rank}
        </SvgText>
      </Svg>
    </View>
  );
}

/** A small solid crown for the leader. */
export function Crown({ size = 22, color = METALS[1].disc, jewel }: { size?: number; color?: string; jewel?: string }) {
  const { c } = useTheme();
  return (
    <View accessible accessibilityLabel="Crown, leader" style={{ width: size, height: size * 0.72 }}>
      <Svg width={size} height={size * 0.72} viewBox="0 0 40 29">
        <Path d="M3 9l8.5 7L20 3l8.5 13L37 9l-3.5 15h-27z" fill={color} />
        <Path d="M6.5 25.5h27v3h-27z" fill={METALS[1].ring} />
        <Circle cx={3} cy={8} r={2.6} fill={color} />
        <Circle cx={20} cy={2.6} r={2.6} fill={color} />
        <Circle cx={37} cy={8} r={2.6} fill={color} />
        <Circle cx={20} cy={17.5} r={2.4} fill={jewel ?? c.accent} />
      </Svg>
    </View>
  );
}

/* ── The Shuttle Laurel: only the all-time Elo leader wears it ──────────── */

const LAUREL_GOLD = '#D9AE3E';
const LAUREL_DEEP = '#A9811F';

type Pt = [number, number];

/** Leaves placed along a curved stem, alternating sides, on a 100 x 90 grid. */
function branchLeaves(mirror: boolean) {
  const P0: Pt = [47, 86];
  const P1: Pt = [5, 66];
  const P2: Pt = [17, 9];
  const at = (t: number): Pt => [
    (1 - t) ** 2 * P0[0] + 2 * (1 - t) * t * P1[0] + t ** 2 * P2[0],
    (1 - t) ** 2 * P0[1] + 2 * (1 - t) * t * P1[1] + t ** 2 * P2[1],
  ];
  const dir = (t: number): Pt => [
    2 * (1 - t) * (P1[0] - P0[0]) + 2 * t * (P2[0] - P1[0]),
    2 * (1 - t) * (P1[1] - P0[1]) + 2 * t * (P2[1] - P1[1]),
  ];
  const fx = (x: number) => (mirror ? 100 - x : x);
  const stem = `M${fx(P0[0])} ${P0[1]} Q${fx(P1[0])} ${P1[1]} ${fx(P2[0])} ${P2[1]}`;
  const leaves = [0.1, 0.22, 0.34, 0.46, 0.58, 0.7, 0.82, 0.94].map((t, i) => {
    const [x, y] = at(t);
    const [dx, dy] = dir(t);
    const len = Math.hypot(dx, dy);
    // Unit normal, alternating outward and inward.
    const side = i % 2 === 0 ? 1 : -1;
    const nx = (-dy / len) * 4.2 * side;
    const ny = (dx / len) * 4.2 * side;
    const angle = (Math.atan2(dy, dx) * 180) / Math.PI + 32 * side;
    const cx = fx(x + nx);
    const cy = y + ny;
    return { cx, cy, rotate: mirror ? 180 - angle : angle, deep: i % 3 === 1, last: t > 0.9 };
  });
  return { stem, leaves };
}

function LaurelSvg({ width, height }: { width: number; height: number }) {
  const { c } = useTheme();
  return (
    <Svg width={width} height={height} viewBox="0 0 100 90">
      {[false, true].map((mirror) => {
        const { stem, leaves } = branchLeaves(mirror);
        return (
          <G key={String(mirror)}>
            <Path d={stem} stroke={LAUREL_DEEP} strokeWidth={1.6} fill="none" strokeLinecap="round" />
            {leaves.map((l, i) => (
              <Ellipse
                key={i}
                cx={l.cx}
                cy={l.cy}
                rx={l.last ? 5.4 : 6.6}
                ry={l.last ? 2.6 : 3}
                fill={l.deep ? LAUREL_DEEP : LAUREL_GOLD}
                transform={`rotate(${l.rotate.toFixed(1)} ${l.cx.toFixed(1)} ${l.cy.toFixed(1)})`}
              />
            ))}
          </G>
        );
      })}
      {/* The jewel: a shuttlecock cork where the branches meet. */}
      <Circle cx={50} cy={84.5} r={5.2} fill={c.accent} />
      <Path d="M45.6 82.6h8.8" stroke={LAUREL_GOLD} strokeWidth={1.4} strokeLinecap="round" />
    </Svg>
  );
}

/** Wraps an avatar in the laurel. `size` is the avatar's size. */
export function LaurelFrame({ size, children }: { size: number; children: React.ReactNode }) {
  const w = size * 1.62;
  const h = size * 1.42;
  return (
    <View accessible accessibilityLabel="All-time number one by Elo" style={{ width: w, height: h, alignItems: 'center' }}>
      <View style={{ position: 'absolute', inset: 0 }} pointerEvents="none">
        <LaurelSvg width={w} height={h} />
      </View>
      <View style={{ marginTop: h * 0.13 }}>{children}</View>
    </View>
  );
}

/** The laurel on its own, small, for labels and rows. */
export function LaurelMark({ size = 18 }: { size?: number }) {
  return (
    <View accessible accessibilityLabel="All-time number one by Elo" style={{ width: size, height: size * 0.9 }}>
      <LaurelSvg width={size} height={size * 0.9} />
    </View>
  );
}
