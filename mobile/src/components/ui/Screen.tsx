import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, View, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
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

/** Every page: safe-area padding, the page background, optional pull-to-refresh. */
export function Screen({ children, withTabBar, contentStyle, onRefresh }: Props) {
  const insets = useSafeAreaInsets();
  const { c } = useTheme();
  const [refreshing, setRefreshing] = useState(false);
  const refresh = async () => {
    setRefreshing(true);
    try {
      await onRefresh?.();
    } finally {
      setRefreshing(false);
    }
  };
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.bg }}
      contentContainerStyle={[
        styles.content,
        {
          paddingTop: insets.top + space.md,
          paddingBottom: (withTabBar ? TAB_BAR_HEIGHT + insets.bottom : insets.bottom) + space.xxl,
        },
        contentStyle,
      ]}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      refreshControl={
        onRefresh ? (
          <RefreshControl
            refreshing={refreshing}
            onRefresh={refresh}
            tintColor={c.accent}
            colors={[c.accent]}
            progressBackgroundColor={c.surfaceRaised}
            progressViewOffset={insets.top}
          />
        ) : undefined
      }
    >
      {children}
    </ScrollView>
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
