import { router } from 'expo-router';
import { Pressable, View } from 'react-native';
import type { PlayerSummary } from '@/lib/derive';
import { tierFor } from '@/lib/tiers';
import { useTheme } from '@/providers/ThemeProvider';
import { fonts, radius } from '@/theme/tokens';
import { LaurelMark, Medal, type MedalRank } from './Awards';
import { Avatar } from './ui/Avatar';
import { Icon } from './ui/Icon';
import { Sparkline } from './ui/Stats';
import { Text } from './ui/Text';

export function TierBadge({ elo, compact }: { elo: number; compact?: boolean }) {
  const { c } = useTheme();
  const tier = tierFor(elo);
  const top = elo >= 1300;
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 5,
        alignSelf: 'flex-start',
        paddingHorizontal: compact ? 0 : 10,
        paddingVertical: compact ? 0 : 4,
        borderRadius: radius.pill,
        backgroundColor: compact ? 'transparent' : top ? c.goldSoft : c.surfaceSunk,
      }}
    >
      <Icon name={tier.icon} size={compact ? 13 : 14} color={top ? c.gold : c.muted} strokeWidth={1.9} />
      <Text style={{ fontFamily: fonts.bodyMedium, fontSize: compact ? 12 : 13 }} color={top ? c.gold : c.muted}>
        {tier.label}
      </Text>
    </View>
  );
}

/** Tappable player row: avatar, name and tier, Elo with its recent line. */
export function PlayerRow({ summary, rank, topper }: { summary: PlayerSummary; rank?: number; topper?: boolean }) {
  const { c } = useTheme();
  const p = summary.player;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${p.name}, Elo ${Math.round(p.elo_rating)}, ${tierFor(p.elo_rating).label}`}
      onPress={() => router.push({ pathname: '/player/[id]', params: { id: p.id } })}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        minHeight: 64,
        paddingVertical: 10,
        paddingHorizontal: 4,
        borderRadius: radius.md,
        backgroundColor: pressed ? c.surfaceSunk : 'transparent',
      })}
    >
      {rank != null && rank <= 3 ? (
        <View style={{ width: 22, alignItems: 'center' }}>
          <Medal rank={rank as MedalRank} size={16} />
        </View>
      ) : rank != null ? (
        <Text variant="mono" color={c.faint} style={{ width: 22, textAlign: 'right' }}>
          {String(rank).padStart(2, '0')}
        </Text>
      ) : null}
      <Avatar name={p.name} size={42} />
      <View style={{ flex: 1, gap: 2 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Text variant="bodyStrong" numberOfLines={1} style={{ flexShrink: 1 }}>
            {p.name}
          </Text>
          {topper ? <LaurelMark size={20} /> : null}
        </View>
        <TierBadge elo={p.elo_rating} compact />
      </View>
      <Sparkline values={summary.eloHistory.slice(-12)} width={56} height={24} />
      <Text variant="figureSm" style={{ minWidth: 52, textAlign: 'right' }}>
        {Math.round(p.elo_rating)}
      </Text>
    </Pressable>
  );
}
