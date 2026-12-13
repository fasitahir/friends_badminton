import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Animated, Platform, Pressable, StyleSheet, View, type ViewStyle } from 'react-native';
import { GestureDetector, ScrollView, usePanGesture } from 'react-native-gesture-handler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CourtPull, PULL_THRESHOLD } from '@/components/CourtPull';
import { TAB_BAR_HEIGHT } from '@/components/TabBar';
import { useTheme } from '@/providers/ThemeProvider';
import { hit, space } from '@/theme/tokens';
import { Icon } from './Icon';
import { Text } from './Text';

type Props = {
  children: React.ReactNode;
  /** Leave room for the tab bar. */
  withTabBar?: boolean;
  contentStyle?: ViewStyle;
  onRefresh?: () => Promise<unknown>;
};

/**
 * Pull-to-refresh, kept outside React state. The pan runs alongside the
 * page's scrolling (both native), so it works wherever the finger lands:
 * cards, chips or lists. It only pulls while the page sits at the top.
 */
function createPull(setRefreshing: (v: boolean) => void) {
  const value = new Animated.Value(0);
  let scrollY = 0;
  let busy = false;
  let refresh: (() => Promise<unknown>) | undefined;
  let base: number | null = null;
  let current = 0;

  const settle = (toValue: number) => Animated.spring(value, { toValue, useNativeDriver: true, bounciness: 4, speed: 14 }).start();
  // Resistance grows the further you pull, like stretching a net.
  const stretch = (dy: number) => Math.min(130, Math.max(0, dy) * 0.55);

  const run = async () => {
    busy = true;
    setRefreshing(true);
    settle(PULL_THRESHOLD);
    if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    try {
      // A short minimum so the rally reads as intentional, never a flicker.
      await Promise.all([refresh?.(), new Promise((r) => setTimeout(r, 900))]);
    } finally {
      settle(0);
      setRefreshing(false);
      busy = false;
    }
  };

  return {
    value,
    /** Finger moved down by translationY since the pan began. */
    update(translationY: number) {
      if (!refresh || busy) return;
      if (scrollY > 1) {
        // Still scrolling back up to the top: the pull starts once it gets there.
        base = null;
        if (current) {
          current = 0;
          value.setValue(0);
        }
        return;
      }
      if (base === null) base = translationY;
      current = stretch(translationY - base);
      value.setValue(current);
    },
    release() {
      base = null;
      if (busy) return;
      if (current >= PULL_THRESHOLD) run();
      else if (current > 0) settle(0);
      current = 0;
    },
    setScrollY: (y: number) => {
      scrollY = y;
    },
    setRefresh: (fn?: () => Promise<unknown>) => {
      refresh = fn;
    },
  };
}

/** Every page: safe-area padding, the page background, optional branded pull-to-refresh. */
export function Screen({ children, withTabBar, contentStyle, onRefresh }: Props) {
  const insets = useSafeAreaInsets();
  const { c } = useTheme();
  const [refreshing, setRefreshing] = useState(false);
  const [pull] = useState(() => createPull(setRefreshing));
  useEffect(() => pull.setRefresh(onRefresh), [pull, onRefresh]);

  // Downward drags only; a sideways swipe (chips, player pickers) cancels it.
  const pan = usePanGesture({
    enabled: !!onRefresh,
    activeOffsetY: 10,
    failOffsetX: [-24, 24],
    disableReanimated: true,
    runOnJS: true,
    onUpdate: (e) => pull.update(e.translationY),
    onFinalize: () => pull.release(),
  });

  return (
    <GestureDetector gesture={pan}>
      <View style={{ flex: 1, backgroundColor: c.bg }}>
      {onRefresh ? <CourtPull pull={pull.value} refreshing={refreshing} top={insets.top} /> : null}
      <Animated.View style={{ flex: 1, transform: [{ translateY: pull.value }] }}>
        <ScrollView
          simultaneousWith={pan}
          style={{ flex: 1 }}
          contentContainerStyle={[
            styles.content,
            {
              paddingTop: insets.top + space.md,
              paddingBottom: (withTabBar ? TAB_BAR_HEIGHT + insets.bottom : insets.bottom) + space.xxl,
            },
            contentStyle,
          ]}
          onScroll={(e) => pull.setScrollY(e.nativeEvent.contentOffset.y)}
          scrollEventThrottle={16}
          overScrollMode="never"
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {children}
        </ScrollView>
      </Animated.View>
      </View>
    </GestureDetector>
  );
}

type HeaderProps = {
  eyebrow?: string;
  title: string;
  right?: React.ReactNode;
  back?: boolean;
};

/** Large page title with a small mono eyebrow above it. */
export function PageHeader({ eyebrow, title, right, back }: HeaderProps) {
  const { c } = useTheme();
  return (
    <View style={styles.header}>
      {back ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Back"
          hitSlop={8}
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
          style={({ pressed }) => [styles.back, { backgroundColor: pressed ? c.surfaceSunk : 'transparent' }]}
        >
          <Icon name="back" size={24} />
        </Pressable>
      ) : null}
      <View style={styles.titleRow}>
        <View style={{ flex: 1, gap: 4 }}>
          {eyebrow ? <Text variant="label">{eyebrow}</Text> : null}
          <Text variant="display" numberOfLines={2}>
            {title}
          </Text>
        </View>
        {right}
      </View>
    </View>
  );
}

/** Round icon button used in headers. */
export function IconButton({
  icon,
  label,
  onPress,
}: {
  icon: React.ComponentProps<typeof Icon>['name'];
  label: string;
  onPress: () => void;
}) {
  const { c } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [
        styles.iconButton,
        { borderColor: c.line, backgroundColor: pressed ? c.surfaceSunk : c.surface },
      ]}
    >
      <Icon name={icon} size={20} />
    </Pressable>
  );
}

/** Small section title with an optional action on the right. */
export function SectionTitle({ title, action }: { title: string; action?: React.ReactNode }) {
  return (
    <View style={styles.section}>
      <Text variant="label">{title}</Text>
      {action}
    </View>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: space.xl, gap: space.xl },
  header: { gap: space.md, marginBottom: -space.xs },
  back: { width: hit, height: hit, marginLeft: -12, borderRadius: hit / 2, alignItems: 'center', justifyContent: 'center' },
  titleRow: { flexDirection: 'row', alignItems: 'flex-end', gap: space.md },
  iconButton: { width: 44, height: 44, borderRadius: 22, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  section: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: -space.sm },
});
