import { router } from 'expo-router';
import { Pressable, View } from 'react-native';
import { useTheme } from '@/providers/ThemeProvider';
import { fonts, radius } from '@/theme/tokens';
import { Crown, LaurelFrame, Medal, type MedalRank } from './Awards';
import { Avatar } from './ui/Avatar';
import { Meter } from './ui/Stats';
import { Text } from './ui/Text';

export type BoardRow = {
  id: string;
  name: string;
  value: string;
  sub: string;
  /** 0..1 for the thin meter under the row. */
  meter?: number;
};

const open = (id: string) => router.push({ pathname: '/player/[id]', params: { id } });

/** Top three on a podium (2-1-3), everyone else in a ranked list. */
export function Leaderboard({ rows, gold }: { rows: BoardRow[]; gold?: boolean }) {
  const { c } = useTheme();
  const podium = rows.length >= 3 ? rows.slice(0, 3) : [];
  const rest = rows.length >= 3 ? rows.slice(3) : rows;
  const valueColor = gold ? c.gold : c.ink;

  return (
    <View style={{ gap: 16 }}>
      {podium.length ? (
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 8 }}>
          {[1, 0, 2].map((i) => {
            const r = podium[i];
            const first = i === 0;
            const blockH = first ? 64 : i === 1 ? 44 : 32;
            return (
              <Pressable
                key={r.id}
                accessibilityRole="button"
                accessibilityLabel={`Rank ${i + 1}, ${r.name}, ${r.value}`}
                onPress={() => open(r.id)}
                style={({ pressed }) => ({ flex: 1, alignItems: 'center', gap: 8, opacity: pressed ? 0.8 : 1 })}
              >
                {first && gold ? (
                  // Elo standings: the leader is the all-time topper, so the laurel, not a crown.
                  <LaurelFrame size={56}>
                    <Avatar name={r.name} size={56} ring={c.gold} />
                  </LaurelFrame>
                ) : (
                  <View style={{ alignItems: 'center', paddingTop: first ? 14 : 0 }}>
                    {first ? (
                      <View style={{ position: 'absolute', top: -4, zIndex: 1 }}>
                        <Crown size={30} />
                      </View>
                    ) : null}
                    <Avatar name={r.name} size={first ? 60 : 48} ring={first ? c.accent : undefined} />
                    <View style={{ position: 'absolute', right: -11, bottom: -14 }}>
                      <Medal rank={(i + 1) as MedalRank} size={first ? 28 : 24} />
                    </View>
                  </View>
                )}
                <View style={{ alignItems: 'center' }}>
                  <Text variant="bodyStrong" numberOfLines={1} style={{ maxWidth: 104 }}>
                    {r.name.split(' ')[0]}
                  </Text>
                  <Text variant={first ? 'figure' : 'figureSm'} color={valueColor}>
                    {r.value}
                  </Text>
                </View>
                <View
                  style={{
                    alignSelf: 'stretch',
                    height: blockH,
                    borderTopLeftRadius: radius.md,
                    borderTopRightRadius: radius.md,
                    backgroundColor: first ? (gold ? c.goldSoft : c.accentSoft) : c.surfaceSunk,
                    alignItems: 'center',
                    paddingTop: 8,
                  }}
                >
                  <Text
                    style={{ fontFamily: fonts.monoMedium, fontSize: 13 }}
                    color={first ? (gold ? c.gold : c.accent) : c.muted}
                  >
                    {String(i + 1).padStart(2, '0')}
                  </Text>
                </View>
              </Pressable>
            );
          })}
        </View>
      ) : null}

      {rest.length ? (
        <View style={{ borderTopWidth: podium.length ? 1 : 0, borderTopColor: c.line }}>
          {rest.map((r, idx) => {
            const rank = idx + 1 + podium.length;
            return (
              <Pressable
                key={r.id}
                accessibilityRole="button"
                accessibilityLabel={`Rank ${rank}, ${r.name}, ${r.value}, ${r.sub}`}
                onPress={() => open(r.id)}
                style={({ pressed }) => ({
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 12,
                  minHeight: 64,
                  paddingVertical: 10,
                  borderBottomWidth: 1,
                  borderBottomColor: c.line,
                  backgroundColor: pressed ? c.surfaceSunk : 'transparent',
                })}
              >
                <Text variant="mono" color={c.faint} style={{ width: 22, textAlign: 'right' }}>
                  {String(rank).padStart(2, '0')}
                </Text>
                <Avatar name={r.name} size={36} />
                <View style={{ flex: 1, gap: 6 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 8 }}>
                    <Text variant="bodyMedium" numberOfLines={1} style={{ flex: 1 }}>
                      {r.name}
                    </Text>
                    <Text variant="figureSm" color={valueColor} style={{ fontSize: 17 }}>
                      {r.value}
                    </Text>
                  </View>
                  {r.meter != null ? <Meter value={r.meter} height={3} color={gold ? c.gold : c.ink} /> : null}
                  <Text variant="caption" numberOfLines={1} style={{ fontSize: 12, lineHeight: 15 }}>
                    {r.sub}
                  </Text>
                </View>
              </Pressable>
            );
          })}
        </View>
      ) : null}
    </View>
  );
}
