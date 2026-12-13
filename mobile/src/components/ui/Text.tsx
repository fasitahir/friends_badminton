import { Text as RNText, StyleSheet, type TextProps, type TextStyle } from 'react-native';
import { useTheme } from '@/providers/ThemeProvider';
import { fonts } from '@/theme/tokens';

export type TextVariant =
  | 'display'
  | 'title'
  | 'heading'
  | 'figureXL'
  | 'figure'
  | 'figureSm'
  | 'body'
  | 'bodyMedium'
  | 'bodyStrong'
  | 'label'
  | 'caption'
  | 'mono';

type Props = TextProps & {
  variant?: TextVariant;
  color?: string;
  align?: TextStyle['textAlign'];
};

/** Big display text is already large; cap system font scaling so layouts hold. */
const MAX_SCALE: Record<TextVariant, number> = {
  display: 1.1,
  title: 1.25,
  heading: 1.35,
  figureXL: 1.1,
  figure: 1.2,
  figureSm: 1.35,
  body: 1.6,
  bodyMedium: 1.6,
  bodyStrong: 1.6,
  label: 1.5,
  caption: 1.6,
  mono: 1.5,
};

export function Text({ variant = 'body', color, align, style, ...rest }: Props) {
  const { c } = useTheme();
  const isHeader = variant === 'display' || variant === 'title' || variant === 'heading';
  const muted = variant === 'label' || variant === 'caption';
  return (
    <RNText
      maxFontSizeMultiplier={MAX_SCALE[variant]}
      accessibilityRole={isHeader ? 'header' : undefined}
      {...rest}
      style={[
        styles[variant],
        { color: color ?? (muted ? c.muted : c.ink) },
        align ? { textAlign: align } : null,
        style,
      ]}
    />
  );
}

const tabular: TextStyle = { fontVariant: ['tabular-nums', 'lining-nums'] };

const styles = StyleSheet.create({
  display: { fontFamily: fonts.displayBold, fontSize: 34, lineHeight: 40, letterSpacing: -1 },
  title: { fontFamily: fonts.displayBold, fontSize: 26, lineHeight: 32, letterSpacing: -0.6 },
  heading: { fontFamily: fonts.display, fontSize: 18, lineHeight: 24, letterSpacing: -0.2 },
  figureXL: { fontFamily: fonts.displayBold, fontSize: 64, lineHeight: 68, letterSpacing: -2.5, ...tabular },
  figure: { fontFamily: fonts.displayBold, fontSize: 30, lineHeight: 36, letterSpacing: -1, ...tabular },
  figureSm: { fontFamily: fonts.display, fontSize: 20, lineHeight: 26, letterSpacing: -0.4, ...tabular },
  body: { fontFamily: fonts.body, fontSize: 15, lineHeight: 21 },
  bodyMedium: { fontFamily: fonts.bodyMedium, fontSize: 15, lineHeight: 21 },
  bodyStrong: { fontFamily: fonts.bodySemibold, fontSize: 15, lineHeight: 21 },
  label: { fontFamily: fonts.monoMedium, fontSize: 11, lineHeight: 14, letterSpacing: 1.4, textTransform: 'uppercase' },
  caption: { fontFamily: fonts.body, fontSize: 13, lineHeight: 18 },
  mono: { fontFamily: fonts.mono, fontSize: 13, lineHeight: 18, ...tabular },
});
