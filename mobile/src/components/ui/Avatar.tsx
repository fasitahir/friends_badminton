import { View } from 'react-native';
import { initials } from '@/lib/format';
import { useTheme } from '@/providers/ThemeProvider';
import { fonts } from '@/theme/tokens';
import { Text } from './Text';

function hash(name: string) {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = name.charCodeAt(i) + ((h << 5) - h);
  return Math.abs(h);
}

/** Solid colour tile with initials. Colour is stable per name. */
export function Avatar({ name, size = 40, ring }: { name: string; size?: number; ring?: string }) {
  const { c } = useTheme();
  const bg = c.avatars[hash(name) % c.avatars.length];
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{
        width: size,
        height: size,
        borderRadius: size * 0.32,
        backgroundColor: bg,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: ring ? 2 : 0,
        borderColor: ring,
      }}
    >
      <Text
        style={{ fontFamily: fonts.displayBold, fontSize: size * 0.38, lineHeight: size * 0.46, letterSpacing: -0.3 }}
        color="#FFFFFF"
        maxFontSizeMultiplier={1}
      >
        {initials(name)}
      </Text>
    </View>
  );
}
