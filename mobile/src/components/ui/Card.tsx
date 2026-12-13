import { Pressable, View, type PressableProps, type ViewProps, type ViewStyle } from 'react-native';
import { useStyles } from '@/providers/ThemeProvider';
import { radius } from '@/theme/tokens';

type Tone = 'surface' | 'sunk' | 'ink' | 'gold' | 'accent';

export function Card({ tone = 'surface', style, ...rest }: ViewProps & { tone?: Tone }) {
  const s = useCardStyles();
  return <View {...rest} style={[s.base, s[tone], style]} />;
}

/** A card that is also a button: dims slightly while pressed. */
export function PressableCard({
  tone = 'surface',
  style,
  ...rest
}: Omit<PressableProps, 'style'> & { tone?: Tone; style?: ViewStyle }) {
  const s = useCardStyles();
  return (
    <Pressable
      accessibilityRole="button"
      {...rest}
      style={({ pressed }) => [s.base, s[tone], style, pressed && { opacity: 0.86 }]}
    />
  );
}

function useCardStyles() {
  return useStyles((c) => ({
    base: { borderRadius: radius.lg, padding: 16, gap: 12 },
    surface: { backgroundColor: c.surface, borderWidth: 1, borderColor: c.line },
    sunk: { backgroundColor: c.surfaceSunk },
    ink: { backgroundColor: c.scheme === 'dark' ? c.surfaceRaised : c.ink, overflow: 'hidden' },
    gold: { backgroundColor: c.goldSoft },
    accent: { backgroundColor: c.accentSoft },
  }));
}
