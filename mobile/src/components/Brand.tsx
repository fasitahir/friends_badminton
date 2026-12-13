import { View } from 'react-native';
import Svg, { Circle, G, Line, Path, Rect } from 'react-native-svg';
import { useTheme } from '@/providers/ThemeProvider';
import { fonts } from '@/theme/tokens';
import { Text } from './ui/Text';

/**
 * The Shuttle Stats mark: a red cork and three feather vanes whose tips rise in
 * even steps, joined by the skirt's rim, so it reads as both a shuttlecock and
 * a rising trend line. Source of truth: brand/render-icons.mjs.
 */
export function BrandMark({ size = 28, ink, cork }: { size?: number; ink?: string; cork?: string }) {
  const { c } = useTheme();
  const stroke = ink ?? c.ink;
  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Svg width={size} height={size} viewBox="250 160 524 700">
        <G fill="none" stroke={stroke} strokeLinecap="round" strokeLinejoin="round">
          <Path strokeWidth={60} d="M466 640 L326 330 M512 630 L512 268 M554 638 L702 206" />
          <Path strokeWidth={40} d="M326 330 L512 268 L702 206" />
          <Path strokeWidth={44} d="M470 616 L554 616" />
        </G>
        <Circle cx={512} cy={736} r={96} fill={cork ?? c.accent} />
      </Svg>
    </View>
  );
}

/** Mark + wordmark lockup used at the top of Home. */
export function Wordmark() {
  const { c } = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }} accessible accessibilityLabel="Shuttle Stats">
      <BrandMark size={26} />
      <Text style={{ fontFamily: fonts.displayBold, fontSize: 19, letterSpacing: -0.4 }} color={c.ink}>
        Shuttle<Text style={{ fontFamily: fonts.display, fontSize: 19 }} color={c.muted}> Stats</Text>
      </Text>
    </View>
  );
}

/**
 * Half a badminton court in hairlines, used as a quiet texture on the hero card.
 * Proportions follow a real court (6.1 m wide, short service line 1.98 m from the net).
 */
export function CourtLines({ width, height, color, opacity = 0.14 }: { width: number; height: number; color: string; opacity?: number }) {
  const w = width;
  const h = height;
  const short = h * (1.98 / 6.7);
  const longDoubles = h * (0.76 / 6.7);
  const side = w * (0.46 / 6.1);
  return (
    <Svg width={w} height={h} style={{ position: 'absolute', right: 0, bottom: 0 }} pointerEvents="none">
      <G stroke={color} strokeOpacity={opacity} strokeWidth={1.25} fill="none">
        <Rect x={0.75} y={0.75} width={w - 1.5} height={h * 2} />
        <Line x1={side} y1={0} x2={side} y2={h} />
        <Line x1={w - side} y1={0} x2={w - side} y2={h} />
        <Line x1={0} y1={longDoubles} x2={w} y2={longDoubles} />
        <Line x1={0} y1={h - short} x2={w} y2={h - short} />
        <Line x1={w / 2} y1={0} x2={w / 2} y2={h - short} />
      </G>
    </Svg>
  );
}
