import * as Haptics from 'expo-haptics';
import { router, usePathname, type Href } from 'expo-router';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/providers/ThemeProvider';
import { fonts } from '@/theme/tokens';
import { Icon, type IconName } from './ui/Icon';
import { Text } from './ui/Text';

export const TAB_BAR_HEIGHT = 64;

type Tab = { href: Href; match: (p: string) => boolean; label: string; icon: IconName };

const tabs: Tab[] = [
  { href: '/', match: (p) => p === '/', label: 'Home', icon: 'home' },
  { href: '/players', match: (p) => p.startsWith('/players'), label: 'Players', icon: 'players' },
  { href: '/sessions', match: (p) => p.startsWith('/sessions'), label: 'Sessions', icon: 'calendar' },
  { href: '/stats', match: (p) => p.startsWith('/stats'), label: 'Stats', icon: 'chart' },
  { href: '/records', match: (p) => p.startsWith('/records'), label: 'Records', icon: 'trophy' },
];

/** Five tabs. The active one gets a short red rule above it and a filled pill behind the icon. */
export function TabBar() {
  const insets = useSafeAreaInsets();
  const pathname = usePathname();
  const { c } = useTheme();

  return (
    <View
      accessibilityRole="tablist"
      style={[
        styles.bar,
        {
          height: TAB_BAR_HEIGHT + insets.bottom,
          paddingBottom: insets.bottom,
          backgroundColor: c.tabBar,
          borderTopColor: c.line,
        },
      ]}
    >
      {tabs.map((t) => {
        const active = t.match(pathname);
        const tint = active ? c.ink : c.muted;
        return (
          <Pressable
            key={t.label}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            accessibilityLabel={t.label}
            onPress={() => {
              if (!active && Platform.OS !== 'web') Haptics.selectionAsync().catch(() => {});
              router.navigate(t.href);
            }}
            style={styles.tab}
          >
            <View style={[styles.pill, active && { backgroundColor: c.surfaceSunk }]}>
              <Icon name={t.icon} size={22} color={tint} strokeWidth={active ? 2 : 1.7} />
            </View>
            <Text
              maxFontSizeMultiplier={1.2}
              style={[styles.label, { fontFamily: active ? fonts.bodySemibold : fonts.bodyMedium }]}
              color={tint}
            >
              {t.label}
            </Text>
            {active ? <View style={[styles.rule, { backgroundColor: c.accent }]} /> : null}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    paddingTop: 6,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'flex-start', gap: 2, minHeight: 52 },
  pill: { width: 56, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  label: { fontSize: 11, lineHeight: 14 },
  rule: { position: 'absolute', top: -6, width: 20, height: 2, borderRadius: 1 },
});
