import * as Haptics from 'expo-haptics';
import { Platform, Pressable, ScrollView, View } from 'react-native';
import { useStyles, useTheme } from '@/providers/ThemeProvider';
import { fonts, radius } from '@/theme/tokens';
import { Text } from './Text';

type Option<T extends string> = { value: T; label: string };

function tick() {
  if (Platform.OS !== 'web') Haptics.selectionAsync().catch(() => {});
}

/** Equal-width segmented control, for 2-4 options. */
export function Segmented<T extends string>({
  options,
  value,
  onChange,
}: {
  options: Option<T>[];
  value: T;
  onChange: (v: T) => void;
}) {
  const { c } = useTheme();
  const s = useStyles((c) => ({
    track: { flexDirection: 'row', backgroundColor: c.surfaceSunk, borderRadius: radius.md, padding: 3 },
    item: { flex: 1, minHeight: 40, borderRadius: radius.md - 3, alignItems: 'center', justifyContent: 'center' },
    active: {
      backgroundColor: c.scheme === 'dark' ? c.surfaceRaised : c.surfaceRaised,
      shadowColor: '#000',
      shadowOpacity: c.scheme === 'dark' ? 0 : 0.06,
      shadowRadius: 4,
      shadowOffset: { width: 0, height: 1 },
      elevation: c.scheme === 'dark' ? 0 : 1,
    },
  }));
  return (
    <View style={s.track} accessibilityRole="tablist">
      {options.map((o) => {
        const active = o.value === value;
        return (
          <Pressable
            key={o.value}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            onPress={() => {
              if (!active) tick();
              onChange(o.value);
            }}
            style={[s.item, active && s.active]}
          >
            <Text
              style={{ fontFamily: active ? fonts.bodySemibold : fonts.bodyMedium, fontSize: 14 }}
              color={active ? c.ink : c.muted}
            >
              {o.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Horizontally scrolling chips, for longer lists such as months. */
export function Chips<T extends string>({
  options,
  value,
  onChange,
}: {
  options: Option<T>[];
  value: T;
  onChange: (v: T) => void;
}) {
  const { c } = useTheme();
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{ gap: 8, paddingHorizontal: 20 }}
      style={{ marginHorizontal: -20, flexGrow: 0 }}
    >
      {options.map((o) => {
        const active = o.value === value;
        return (
          <Pressable
            key={o.value}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            onPress={() => {
              if (!active) tick();
              onChange(o.value);
            }}
            style={{
              minHeight: 38,
              paddingHorizontal: 16,
              borderRadius: radius.pill,
              justifyContent: 'center',
              backgroundColor: active ? c.ink : 'transparent',
              borderWidth: 1,
              borderColor: active ? c.ink : c.lineStrong,
            }}
          >
            <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 14 }} color={active ? c.bg : c.inkSoft}>
              {o.label}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}
