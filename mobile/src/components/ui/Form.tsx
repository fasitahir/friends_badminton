import { forwardRef } from 'react';
import { ActivityIndicator, Pressable, TextInput, View, type TextInputProps } from 'react-native';
import { useTheme } from '@/providers/ThemeProvider';
import { fonts, radius } from '@/theme/tokens';
import { Icon, type IconName } from './Icon';
import { Text } from './Text';

type FieldProps = TextInputProps & { label: string; error?: string | null };

/** Labelled text field with a visible label (not placeholder-only) for clarity. */
export type TextInputRef = React.ComponentRef<typeof TextInput>;

export const TextField = forwardRef<TextInputRef, FieldProps>(function TextField({ label, error, style, ...rest }, ref) {
  const { c } = useTheme();
  return (
    <View style={{ gap: 6 }}>
      <Text variant="label">{label}</Text>
      <TextInput
        ref={ref}
        placeholderTextColor={c.faint}
        accessibilityLabel={label}
        {...rest}
        style={[
          {
            minHeight: 52,
            paddingHorizontal: 14,
            borderRadius: radius.md,
            borderWidth: 1,
            borderColor: error ? c.loss : c.lineStrong,
            backgroundColor: c.surface,
            color: c.ink,
            fontFamily: fonts.body,
            fontSize: 16,
          },
          style,
        ]}
      />
      {error ? (
        <Text variant="caption" color={c.loss}>
          {error}
        </Text>
      ) : null}
    </View>
  );
});

type ButtonProps = {
  label: string;
  onPress: () => void;
  icon?: IconName;
  tone?: 'accent' | 'ink' | 'ghost' | 'danger';
  loading?: boolean;
  disabled?: boolean;
};

export function Button({ label, onPress, icon, tone = 'accent', loading, disabled }: ButtonProps) {
  const { c } = useTheme();
  const bg = { accent: c.accent, ink: c.ink, ghost: 'transparent', danger: 'transparent' }[tone];
  const pressedBg = { accent: c.accentPressed, ink: c.inkSoft, ghost: c.surfaceSunk, danger: c.lossSoft }[tone];
  const fg = { accent: c.onAccent, ink: c.bg, ghost: c.ink, danger: c.loss }[tone];
  const off = disabled || loading;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!off, busy: !!loading }}
      disabled={off}
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: 52,
        paddingHorizontal: 20,
        borderRadius: radius.pill,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        backgroundColor: pressed ? pressedBg : bg,
        borderWidth: tone === 'ghost' || tone === 'danger' ? 1 : 0,
        borderColor: tone === 'danger' ? c.loss : c.lineStrong,
        opacity: disabled && !loading ? 0.45 : 1,
      })}
    >
      {loading ? <ActivityIndicator color={fg} /> : icon ? <Icon name={icon} size={19} color={fg} strokeWidth={2} /> : null}
      <Text variant="bodyStrong" color={fg}>
        {label}
      </Text>
    </Pressable>
  );
}
