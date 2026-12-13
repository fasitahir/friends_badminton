import { View } from 'react-native';
import Svg, { Circle, Path, Text as SvgText } from 'react-native-svg';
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
