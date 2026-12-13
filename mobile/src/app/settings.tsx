import Constants from 'expo-constants';
import { router } from 'expo-router';
import { Pressable, View } from 'react-native';
import { BrandMark } from '@/components/Brand';
import { Card } from '@/components/ui/Card';
import { Icon, type IconName } from '@/components/ui/Icon';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { useTheme, type ThemePref } from '@/providers/ThemeProvider';
import { radius } from '@/theme/tokens';

const THEMES: { value: ThemePref; label: string; icon: IconName; hint: string }[] = [
  { value: 'system', label: 'Match phone', icon: 'device', hint: 'Follows your phone setting' },
  { value: 'light', label: 'Day', icon: 'sun', hint: 'Warm paper' },
  { value: 'dark', label: 'Night', icon: 'moon', hint: 'Court lights off' },
];

export default function Settings() {
  const { c, pref, setThemePref } = useTheme();
  return (
    <Screen>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Text variant="title">Settings</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close"
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
          style={({ pressed }) => ({ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? c.surfaceSunk : c.surface, borderWidth: 1, borderColor: c.line })}
        >
          <Icon name="close" size={20} />
        </Pressable>
      </View>

      <View style={{ gap: 10 }}>
        <Text variant="label">Appearance</Text>
        <Card style={{ padding: 6, gap: 0 }}>
          {THEMES.map((t, i) => {
            const active = pref === t.value;
            return (
              <Pressable
                key={t.value}
                accessibilityRole="radio"
                accessibilityState={{ checked: active }}
                onPress={() => setThemePref(t.value)}
                style={({ pressed }) => ({
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 14,
                  minHeight: 60,
                  paddingHorizontal: 12,
                  borderRadius: radius.md,
                  borderTopWidth: i ? 1 : 0,
                  borderTopColor: c.line,
                  backgroundColor: pressed ? c.surfaceSunk : 'transparent',
                })}
              >
                <View style={{ width: 36, height: 36, borderRadius: 10, backgroundColor: active ? c.accentSoft : c.surfaceSunk, alignItems: 'center', justifyContent: 'center' }}>
                  <Icon name={t.icon} size={19} color={active ? c.accent : c.inkSoft} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text variant="bodyStrong">{t.label}</Text>
                  <Text variant="caption">{t.hint}</Text>
                </View>
                <View
                  style={{
                    width: 22,
                    height: 22,
                    borderRadius: 11,
                    borderWidth: active ? 0 : 1.5,
                    borderColor: c.lineStrong,
                    backgroundColor: active ? c.accent : 'transparent',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  {active ? <Icon name="check" size={14} color={c.onAccent} strokeWidth={2.4} /> : null}
                </View>
              </Pressable>
            );
          })}
        </Card>
      </View>

      <View style={{ gap: 10 }}>
        <Text variant="label">About</Text>
        <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <View style={{ width: 52, height: 52, borderRadius: 14, backgroundColor: '#141210', alignItems: 'center', justifyContent: 'center' }}>
            <BrandMark size={34} ink="#F2EEE6" cork="#D23A2C" />
          </View>
          <View style={{ flex: 1 }}>
            <Text variant="bodyStrong">Shuttle Stats</Text>
            <Text variant="caption">Version {Constants.expoConfig?.version ?? '1.0.0'}</Text>
          </View>
        </Card>
        <Card tone="sunk" style={{ flexDirection: 'row', gap: 12 }}>
          <Icon name="info" size={20} color={c.muted} />
          <Text variant="caption" style={{ flex: 1 }}>
            Live from the same database as the Shuttle Stats website. Results are entered on the website by admins and appear here when you pull to refresh.
          </Text>
        </Card>
      </View>
    </Screen>
  );
}
