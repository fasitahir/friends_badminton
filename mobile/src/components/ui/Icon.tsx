import Svg, { Circle, Path } from 'react-native-svg';
import { useTheme } from '@/providers/ThemeProvider';

/** One drawn line-icon set on a 24px grid. No emoji anywhere in the app. */
const paths = {
  home: <Path d="M4 10.5 12 4l8 6.5V20h-5.5v-5.5h-5V20H4z" />,
  players: (
    <>
      <Circle cx="9" cy="8.5" r="3.5" />
      <Path d="M3 20c.6-3.4 3-5.5 6-5.5s5.4 2.1 6 5.5" />
      <Path d="M15.5 5.2a3.5 3.5 0 0 1 0 6.6M17.5 14.8c1.8.7 3 2.5 3.5 5.2" />
    </>
  ),
  calendar: (
    <>
      <Path d="M4 6.5h16V20H4z" />
      <Path d="M4 10.5h16M8.5 3.5v4M15.5 3.5v4" />
    </>
  ),
  chart: <Path d="M4 20h16M7 16.5v-5M12 16.5V7M17 16.5v-8" />,
  trophy: (
    <>
      <Path d="M8 4h8v5a4 4 0 0 1-8 0z" />
      <Path d="M8 6H5v1.5A3 3 0 0 0 8 10.5M16 6h3v1.5a3 3 0 0 1-3 3" />
      <Path d="M12 13v3.5M8.5 20h7M9.5 20l.5-3.5h4l.5 3.5" />
    </>
  ),
  settings: (
    <>
      <Path d="M4 7h10M18 7h2M4 17h4M12 17h8" />
      <Circle cx="16" cy="7" r="2" />
      <Circle cx="10" cy="17" r="2" />
    </>
  ),
  search: (
    <>
      <Circle cx="11" cy="11" r="6.5" />
      <Path d="m20 20-4.2-4.2" />
    </>
  ),
  chevron: <Path d="m9.5 5.5 6.5 6.5-6.5 6.5" />,
  chevronDown: <Path d="m6 9.5 6 6 6-6" />,
  back: <Path d="M14.5 5.5 8 12l6.5 6.5" />,
  close: <Path d="M6.5 6.5l11 11M17.5 6.5l-11 11" />,
  check: <Path d="M5 12.5l4.5 4.5L19 7.5" />,
  sun: (
    <>
      <Circle cx="12" cy="12" r="4" />
      <Path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4" />
    </>
  ),
  moon: <Path d="M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10z" />,
  device: (
    <>
      <Path d="M7 3.5h10v17H7z" />
      <Path d="M11 17.5h2" />
    </>
  ),
  flame: <Path d="M12 21c-3.6 0-6-2.4-6-5.6 0-3.4 2.6-5 3.4-8.4 1.9 1.2 2.6 3 2.6 4.6 1-.6 1.6-1.7 1.8-3 1.9 1.7 4.2 4 4.2 6.8 0 3.2-2.4 5.6-6 5.6z" />,
  snow: <Path d="M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9M9.5 4.5 12 7l2.5-2.5M9.5 19.5 12 17l2.5 2.5" />,
  crown: <Path d="M4 8l4 4 4-6 4 6 4-4-1.5 10h-13zM5.5 20h13" />,
  diamond: <Path d="M7 4.5h10l3.5 5L12 20 3.5 9.5zM3.5 9.5h17M9.5 4.5 8 9.5l4 10.5 4-10.5-1.5-5" />,
  bolt: <Path d="M13 3 5 13.5h6L10 21l8-10.5h-6z" />,
  star: <Path d="m12 4 2.4 5 5.4.7-4 3.7 1 5.4L12 16.2 7.2 18.8l1-5.4-4-3.7 5.4-.7z" />,
  target: (
    <>
      <Circle cx="12" cy="12" r="8" />
      <Circle cx="12" cy="12" r="4.5" />
      <Circle cx="12" cy="12" r="1" />
    </>
  ),
  shuttle: (
    <>
      <Path d="M10.6 14.4 6.5 6M12 14V4.8M13.4 14.4 18 4" />
      <Path d="M6.5 6 12 4.8 18 4" />
      <Circle cx="12" cy="17.5" r="2.5" />
    </>
  ),
  leaf: <Path d="M5 19c0-8 5-13 14-14 0 9-5 14-12 14M5 19l7-7" />,
  medal: (
    <>
      <Path d="M8 3h3l1.5 5M16 3h-3" />
      <Circle cx="12" cy="14.5" r="5.5" />
      <Path d="M12 12v5" />
    </>
  ),
  percent: (
    <>
      <Path d="M18.5 5.5l-13 13" />
      <Circle cx="7.5" cy="7.5" r="2.2" />
      <Circle cx="16.5" cy="16.5" r="2.2" />
    </>
  ),
  layers: <Path d="M12 4 3.5 8.5 12 13l8.5-4.5zM3.5 12.5 12 17l8.5-4.5M3.5 16 12 20.5l8.5-4.5" />,
  duo: (
    <>
      <Circle cx="8.5" cy="9" r="3" />
      <Circle cx="15.5" cy="9" r="3" />
      <Path d="M3 19c.5-3 2.6-5 5.5-5 1.4 0 2.6.4 3.5 1.2.9-.8 2.1-1.2 3.5-1.2 2.9 0 5 2 5.5 5" />
    </>
  ),
  versus: <Path d="M4 6l3.5 10L11 6M20 7.5c-.8-1-2-1.5-3.2-1.5-1.7 0-2.8 1-2.8 2.4 0 3.2 6 2 6 5.3 0 1.4-1.3 2.3-3 2.3-1.3 0-2.6-.6-3.4-1.6" />,
  arrowUp: <Path d="M12 19V5M6 11l6-6 6 6" />,
  arrowDown: <Path d="M12 5v14M6 13l6 6 6-6" />,
  trend: <Path d="M4 17l5.5-5.5 4 4L20 9M15 9h5v5" />,
  scale: <Path d="M12 4v16M6 20h12M5 8h14M5 8l-2.5 6a3 3 0 0 0 5 0zM19 8l-2.5 6a3 3 0 0 0 5 0z" />,
  info: (
    <>
      <Circle cx="12" cy="12" r="8.5" />
      <Path d="M12 11v5.5M12 7.8v.2" />
    </>
  ),
  refresh: <Path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3M19.5 4.5v4.2h-4.2" />,
  cloudOff: <Path d="M3 3l18 18M8.5 7.2A5.5 5.5 0 0 1 17 11h.5a3.5 3.5 0 0 1 2.4 6M17 19H7.5a4.5 4.5 0 0 1-1-8.9" />,
  note: <Path d="M6 4h9l3 3v13H6zM9 10h6M9 13.5h6M9 17h3.5" />,
  external: <Path d="M14 5h5v5M19 5l-8 8M18 14v5H5V6h5" />,
  plus: <Path d="M12 5v14M5 12h14" />,
  edit: <Path d="M4.5 19.5h4l10-10-4-4-10 10zM13 7l4 4" />,
  clock: (
    <>
      <Circle cx="12" cy="12" r="8" />
      <Path d="M12 7.5V12l3 2" />
    </>
  ),
  minus: <Path d="M5 12h14" />,
  trash: (
    <>
      <Path d="M5 7h14M10 7V4.5h4V7" />
      <Path d="M7 7l1 13h8l1-13M10.5 11v5.5M13.5 11v5.5" />
    </>
  ),
  lock: (
    <>
      <Path d="M6 11h12v9.5H6z" />
      <Path d="M8.5 11V8a3.5 3.5 0 0 1 7 0v3" />
    </>
  ),
  logout: (
    <>
      <Path d="M14 4.5h5v15h-5" />
      <Path d="M10 8l-4 4 4 4M6 12h10" />
    </>
  ),
  whistle: (
    <>
      <Path d="M3 10h9.5a5 5 0 1 1-4.6 7H6a3 3 0 0 1-3-3z" />
      <Path d="M12.5 10V6.5h4" />
      <Circle cx="13" cy="15" r="1.4" />
    </>
  ),
} as const;

export type IconName = keyof typeof paths;

type Props = { name: IconName; size?: number; color?: string; strokeWidth?: number };

export function Icon({ name, size = 22, color, strokeWidth = 1.7 }: Props) {
  const { c } = useTheme();
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color ?? c.ink}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      pointerEvents="none"
    >
      {paths[name]}
    </Svg>
  );
}
