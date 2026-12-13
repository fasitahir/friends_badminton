/**
 * Shuttle Stats design tokens. Every colour, size and font in the app comes from here.
 * Two flat palettes, no gradients: warm paper by day, court-night by night.
 * Red is the only loud colour; gold is reserved for Elo.
 */

export type Palette = {
  scheme: 'light' | 'dark';
  bg: string;
  surface: string;
  surfaceSunk: string;
  surfaceRaised: string;
  line: string;
  lineStrong: string;
  ink: string;
  inkSoft: string;
  muted: string;
  faint: string;
  accent: string;
  accentPressed: string;
  onAccent: string;
  accentSoft: string;
  gold: string;
  goldSoft: string;
  win: string;
  winSoft: string;
  loss: string;
  lossSoft: string;
  /** Solid avatar tiles: eight hues of equal weight. */
  avatars: readonly string[];
  tabBar: string;
};

export const light: Palette = {
  scheme: 'light',
  bg: '#F6F3EE',
  surface: '#FCFAF7',
  surfaceSunk: '#EEEAE3',
  surfaceRaised: '#FFFFFF',
  line: '#E6E0D6',
  lineStrong: '#D6CFC3',
  ink: '#16130F',
  inkSoft: '#3A352F',
  muted: '#6B645B',
  faint: '#9A9389',
  accent: '#C2382B',
  accentPressed: '#A32E23',
  onAccent: '#FFFFFF',
  accentSoft: '#F5E4E0',
  gold: '#8E6A16',
  goldSoft: '#F1E8D2',
  win: '#2C7449',
  winSoft: '#E0EDE3',
  loss: '#B23A2E',
  lossSoft: '#F5E3E0',
  avatars: ['#B8463A', '#A8682A', '#7A7A2E', '#3F7D55', '#2E7A7A', '#3D6496', '#6A5296', '#9A4870'],
  tabBar: 'rgba(246,243,238,0.97)',
};

export const dark: Palette = {
  scheme: 'dark',
  bg: '#0F0E0D',
  surface: '#181715',
  surfaceSunk: '#13120F',
  surfaceRaised: '#211F1C',
  line: '#272421',
  lineStrong: '#36322D',
  ink: '#F2EEE6',
  inkSoft: '#D9D3C9',
  muted: '#A39C92',
  faint: '#6E6860',
  accent: '#E5503F',
  accentPressed: '#C94434',
  onAccent: '#FFFFFF',
  accentSoft: '#3A1E1A',
  gold: '#D9B45A',
  goldSoft: '#2E2617',
  win: '#62BF88',
  winSoft: '#17291E',
  loss: '#EE6A5C',
  lossSoft: '#331A17',
  avatars: ['#C9574A', '#C08040', '#9A9A44', '#55A06F', '#459C9C', '#5A84BE', '#8A70BE', '#BE6290'],
  tabBar: 'rgba(15,14,13,0.97)',
};

export const fonts = {
  display: 'SpaceGrotesk_500Medium',
  displayBold: 'SpaceGrotesk_600SemiBold',
  body: 'Geist_400Regular',
  bodyMedium: 'Geist_500Medium',
  bodySemibold: 'Geist_600SemiBold',
  mono: 'GeistMono_400Regular',
  monoMedium: 'GeistMono_500Medium',
} as const;

export const radius = { sm: 8, md: 12, lg: 16, xl: 20, pill: 999 } as const;

export const space = { xxs: 2, xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 28, xxxl: 40 } as const;

/** Minimum touch target (Material guidance is 48dp). */
export const hit = 48;
