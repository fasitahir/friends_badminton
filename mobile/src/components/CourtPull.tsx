import { useEffect, useState } from 'react';
import { Animated, Easing, View } from 'react-native';
import Svg, { Line } from 'react-native-svg';
import { useTheme } from '@/providers/ThemeProvider';
import { BrandMark } from './Brand';

export const PULL_THRESHOLD = 78;
const NET_W = 132;

/**
 * Pull-to-refresh, in the app's own language: as you pull, a shuttlecock drops
 * toward a hairline net and its cork turns red once a release will refresh.
 * While refreshing it rallies back and forth over the net.
 */
export function CourtPull({ pull, refreshing, top }: { pull: Animated.Value; refreshing: boolean; top: number }) {
  const { c } = useTheme();
  const [rally] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (!refreshing) {
      rally.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.timing(rally, { toValue: 2, duration: 1500, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
    );
    loop.start();
    return () => loop.stop();
  }, [refreshing, rally]);

  const reveal = pull.interpolate({ inputRange: [0, 28], outputRange: [0, 1], extrapolate: 'clamp' });
  const ready = pull.interpolate({ inputRange: [PULL_THRESHOLD - 8, PULL_THRESHOLD], outputRange: [0, 1], extrapolate: 'clamp' });
  const drop = pull.interpolate({ inputRange: [0, PULL_THRESHOLD], outputRange: [-26, 0], extrapolate: 'clamp' });
  const tilt = pull.interpolate({ inputRange: [0, PULL_THRESHOLD], outputRange: ['-40deg', '0deg'], extrapolate: 'clamp' });

  // Rally: left to right and back, arcing over the net, tilting into the flight.
  const rallyX = rally.interpolate({ inputRange: [0, 1, 2], outputRange: [-NET_W / 2 + 14, NET_W / 2 - 14, -NET_W / 2 + 14] });
  const rallyY = rally.interpolate({ inputRange: [0, 0.5, 1, 1.5, 2], outputRange: [6, -12, 6, -12, 6] });
  const rallyTilt = rally.interpolate({ inputRange: [0, 0.5, 1, 1.5, 2], outputRange: ['-50deg', '0deg', '50deg', '0deg', '-50deg'] });

  return (
    <Animated.View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ position: 'absolute', top, left: 0, right: 0, height: PULL_THRESHOLD, alignItems: 'center', justifyContent: 'center', opacity: reveal }}
    >
      {/* Net: a hairline with two posts */}
      <View style={{ position: 'absolute', bottom: 18 }}>
        <Svg width={NET_W} height={14}>
          <Line x1={1} y1={1} x2={1} y2={14} stroke={c.lineStrong} strokeWidth={2} strokeLinecap="round" />
          <Line x1={NET_W - 1} y1={1} x2={NET_W - 1} y2={14} stroke={c.lineStrong} strokeWidth={2} strokeLinecap="round" />
          <Line x1={1} y1={2} x2={NET_W - 1} y2={2} stroke={c.lineStrong} strokeWidth={1.25} />
          <Line x1={1} y1={7} x2={NET_W - 1} y2={7} stroke={c.line} strokeWidth={1} strokeDasharray="2 3" />
        </Svg>
      </View>

      <Animated.View
        style={{
          marginBottom: 22,
          transform: refreshing
            ? [{ translateX: rallyX }, { translateY: rallyY }, { rotate: rallyTilt }]
            : [{ translateY: drop }, { rotate: tilt }],
        }}
      >
        {/* Waiting cork underneath, red cork fades in when a release will refresh. */}
        <BrandMark size={26} ink={c.inkSoft} cork={c.faint} />
        <Animated.View style={{ position: 'absolute', opacity: refreshing ? 1 : ready }}>
          <BrandMark size={26} ink={c.inkSoft} />
        </Animated.View>
      </Animated.View>
    </Animated.View>
  );
}
