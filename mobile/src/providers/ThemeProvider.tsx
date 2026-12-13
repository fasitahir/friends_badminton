import * as SystemUI from 'expo-system-ui';
import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { StyleSheet, useColorScheme, type ImageStyle, type TextStyle, type ViewStyle } from 'react-native';
import { getPref, setPref } from '@/lib/storage';
import { dark, light, type Palette } from '@/theme/tokens';

export type ThemePref = 'system' | 'light' | 'dark';

type ThemeValue = { c: Palette; pref: ThemePref; setThemePref: (p: ThemePref) => void };

const ThemeContext = createContext<ThemeValue>({ c: light, pref: 'system', setThemePref: () => {} });

const KEY = 'theme';

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const system = useColorScheme();
  const [pref, setPrefState] = useState<ThemePref>(() => (getPref(KEY) as ThemePref) || 'system');
  const scheme = pref === 'system' ? (system === 'dark' ? 'dark' : 'light') : pref;
  const c = scheme === 'dark' ? dark : light;

  useEffect(() => {
    // Root view colour shows during screen transitions and behind the keyboard.
    SystemUI.setBackgroundColorAsync(c.bg).catch(() => {});
  }, [c.bg]);

  const value = useMemo<ThemeValue>(
    () => ({
      c,
      pref,
      setThemePref: (p) => {
        setPrefState(p);
        setPref(KEY, p);
      },
    }),
    [c, pref],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export const useTheme = () => useContext(ThemeContext);

type NamedStyles = Record<string, ViewStyle | TextStyle | ImageStyle>;

/** Builds a themed StyleSheet once per palette. */
export function useStyles<T extends NamedStyles>(factory: (c: Palette) => T): T {
  const { c } = useTheme();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(() => StyleSheet.create(factory(c)), [c]);
}
