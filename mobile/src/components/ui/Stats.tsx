import { View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import type { SetResult } from '@/lib/derive';
import { useTheme } from '@/providers/ThemeProvider';
import { fonts } from '@/theme/tokens';
import { Text } from './Text';

/** Last five sets, newest on the left: filled = won, outlined = lost. */
export function FormPills({ form, size = 18 }: { form: SetResult[]; size?: number }) {
  const { c } = useTheme();
  const label = form.length ? `Last ${form.length}: ${form.map((f) => (f === 'W' ? 'won' : 'lost')).join(', ')}` : 'No sets yet';
  return (
    <View accessible accessibilityLabel={label} style={{ flexDirection: 'row', gap: 3 }}>
      {form.map((r, i) => (
        <View
          key={i}
          style={{
            width: size,
            height: size,
            borderRadius: 5,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: r === 'W' ? c.win : 'transparent',
            borderWidth: r === 'W' ? 0 : 1.5,
            borderColor: c.loss,
          }}
        >
          <Text
            maxFontSizeMultiplier={1}
            style={{ fontFamily: fonts.monoMedium, fontSize: size * 0.55, lineHeight: size * 0.7 }}
            color={r === 'W' ? '#FFFFFF' : c.loss}
          >
            {r}
          </Text>
        </View>
      ))}
    </View>
  );
}

/** Minimal Elo line. The last point gets a dot. */
export function Sparkline({
  values,
  width = 72,
  height = 26,
  color,
  strokeWidth = 1.8,
}: {
  values: number[];
  width?: number;
  height?: number;
  color?: string;
  strokeWidth?: number;
}) {
  const { c } = useTheme();
  if (values.length < 2) return <View style={{ width, height }} />;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const pad = strokeWidth + 2;
  const pts = values.map((v, i) => [
    (i / (values.length - 1)) * (width - pad * 2) + pad,
    height - pad - ((v - min) / span) * (height - pad * 2),
  ]);
  const d = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ');
  const stroke = color ?? (values[values.length - 1] >= values[0] ? c.win : c.loss);
  const [lx, ly] = pts[pts.length - 1];
  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Svg width={width} height={height}>
        <Path d={d} stroke={stroke} strokeWidth={strokeWidth} fill="none" strokeLinejoin="round" strokeLinecap="round" />
        <Circle cx={lx} cy={ly} r={strokeWidth + 1} fill={stroke} />
      </Svg>
    </View>
  );
}

/** Thin horizontal meter. */
export function Meter({ value, color, track, height = 6 }: { value: number; color?: string; track?: string; height?: number }) {
  const { c } = useTheme();
  const v = Math.max(0, Math.min(1, value));
  return (
    <View style={{ height, borderRadius: height, backgroundColor: track ?? c.surfaceSunk, overflow: 'hidden' }}>
      <View style={{ width: `${v * 100}%`, height, borderRadius: height, backgroundColor: color ?? c.accent }} />
    </View>
  );
}

/** Arc dial for progress toward the next tier. */
export function Dial({ progress, size = 132, color, children }: { progress: number; size?: number; color?: string; children?: React.ReactNode }) {
  const { c } = useTheme();
  const stroke = 8;
  const r = (size - stroke) / 2;
  const cx = size / 2;
  // 270 degree arc, opening at the bottom.
  const start = (135 * Math.PI) / 180;
  const sweep = (270 * Math.PI) / 180;
  const point = (t: number) => [cx + r * Math.cos(start + sweep * t), cx + r * Math.sin(start + sweep * t)];
  const arc = (t: number) => {
    const [x0, y0] = point(0);
    const [x1, y1] = point(t);
    const large = sweep * t > Math.PI ? 1 : 0;
    return `M${x0} ${y0} A${r} ${r} 0 ${large} 1 ${x1} ${y1}`;
  };
  const p = Math.max(0.001, Math.min(1, progress));
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={{ position: 'absolute' }}>
        <Path d={arc(1)} stroke={c.line} strokeWidth={stroke} fill="none" strokeLinecap="round" />
        <Path d={arc(p)} stroke={color ?? c.gold} strokeWidth={stroke} fill="none" strokeLinecap="round" />
      </Svg>
      {children}
    </View>
  );
}
