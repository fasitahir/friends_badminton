import { useEffect, useState } from 'react';
import { Animated, Pressable, View, type ViewStyle } from 'react-native';
import { useTheme } from '@/providers/ThemeProvider';
import { radius } from '@/theme/tokens';
import { Icon, type IconName } from './Icon';
import { Text } from './Text';

/** Calm placeholder block that breathes while data loads. */
export function Skeleton({ height = 20, width, style }: { height?: number; width?: ViewStyle['width']; style?: ViewStyle }) {
  const { c } = useTheme();
  const [opacity] = useState(() => new Animated.Value(0.5));
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 1, duration: 700, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 0.5, duration: 700, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [opacity]);
  return <Animated.View style={[{ height, width: width ?? '100%', borderRadius: radius.md, backgroundColor: c.surfaceSunk, opacity }, style]} />;
}

export function LoadingBlocks() {
  return (
    <View style={{ gap: 14 }} accessibilityLabel="Loading" accessible>
      <Skeleton height={180} style={{ borderRadius: radius.lg }} />
      <Skeleton height={64} />
      <Skeleton height={64} />
      <Skeleton height={64} />
    </View>
  );
}

export function EmptyState({ icon, title, body }: { icon: IconName; title: string; body?: string }) {
  const { c } = useTheme();
  return (
    <View style={{ alignItems: 'center', paddingVertical: 36, gap: 10 }}>
      <View style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: c.surfaceSunk, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name={icon} size={26} color={c.muted} />
      </View>
      <Text variant="heading" align="center">
        {title}
      </Text>
      {body ? (
        <Text variant="caption" align="center" style={{ maxWidth: 280 }}>
          {body}
        </Text>
      ) : null}
    </View>
  );
}

export function ErrorState({ message, onRetry }: { message?: string; onRetry: () => void }) {
  const { c } = useTheme();
  return (
    <View style={{ alignItems: 'center', paddingVertical: 40, gap: 12 }}>
      <View style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: c.accentSoft, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name="cloudOff" size={26} color={c.accent} />
      </View>
      <Text variant="heading" align="center">
        Couldn&apos;t reach the court
      </Text>
      <Text variant="caption" align="center" style={{ maxWidth: 300 }}>
        {message ?? 'Check your connection and try again.'}
      </Text>
      <Pressable
        accessibilityRole="button"
        onPress={onRetry}
        style={({ pressed }) => ({
          marginTop: 4,
          minHeight: 48,
          paddingHorizontal: 22,
          borderRadius: radius.pill,
          backgroundColor: pressed ? c.accentPressed : c.accent,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 8,
        })}
      >
        <Icon name="refresh" size={18} color={c.onAccent} />
        <Text variant="bodyStrong" color={c.onAccent}>
          Try again
        </Text>
      </Pressable>
    </View>
  );
}
