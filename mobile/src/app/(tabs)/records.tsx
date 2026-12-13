import { router } from 'expo-router';
import { useMemo } from 'react';
import { Pressable, View } from 'react-native';
import { LaurelFrame, Medal } from '@/components/Awards';
import { Avatar } from '@/components/ui/Avatar';
import { Card } from '@/components/ui/Card';
import { Icon, type IconName } from '@/components/ui/Icon';
import { PageHeader, Screen } from '@/components/ui/Screen';
import { EmptyState, ErrorState, LoadingBlocks } from '@/components/ui/States';
import { Text } from '@/components/ui/Text';
import { computeRecords } from '@/lib/core/analytics';
import type { RecordEntry, Records } from '@/lib/core/types';
import { useLeague } from '@/lib/data';
import { useTheme } from '@/providers/ThemeProvider';

type Def = { key: keyof Records; title: string; icon: IconName; unit: string; tone?: 'gold' | 'accent' | 'cold' };

const DEFS: Def[] = [
  { key: 'highestElo', title: 'Highest Elo', icon: 'crown', unit: '', tone: 'gold' },
  { key: 'bestWinRate', title: 'Best win rate', icon: 'percent', unit: '%', tone: 'accent' },
  { key: 'longestWinStreak', title: 'Longest win streak', icon: 'flame', unit: ' in a row' },
  { key: 'mostSetsWon', title: 'Most sets won', icon: 'trophy', unit: ' sets' },
  { key: 'bestDuo', title: 'Best duo', icon: 'duo', unit: '%' },
  { key: 'biggestMarginWin', title: 'Biggest win', icon: 'scale', unit: ' pts' },
  { key: 'mostSetsPlayed', title: 'Iron lungs', icon: 'layers', unit: ' sets' },
  { key: 'longestLossStreak', title: 'Longest cold spell', icon: 'snow', unit: ' in a row', tone: 'cold' },
];

export default function RecordsScreen() {
  const { league, isLoading, error, refetch, refresh } = useLeague();
  const records = useMemo(() => (league ? computeRecords(league.players, league.matches) : null), [league]);

  return (
    <Screen withTabBar onRefresh={refresh}>
      <PageHeader eyebrow="All-time hall of fame" title="Records" />
      {isLoading ? (
        <LoadingBlocks />
      ) : error || !records ? (
        <ErrorState message={error?.message} onRetry={() => refetch()} />
      ) : DEFS.every((d) => records[d.key].length === 0) ? (
        <EmptyState icon="trophy" title="No records yet" body="Records fill in as sets are played." />
      ) : (
        <View style={{ gap: 12 }}>
          {DEFS.map((d) => (records[d.key].length ? <RecordCard key={d.key} def={d} entries={records[d.key]} /> : null))}
        </View>
      )}
    </Screen>
  );
}

function RecordCard({ def, entries }: { def: Def; entries: RecordEntry[] }) {
  const { c } = useTheme();
  const { topperId } = useLeague();
  const [top, ...rest] = entries;
  const tint = def.tone === 'gold' ? c.gold : def.tone === 'accent' ? c.accent : c.inkSoft;
  const chip = def.tone === 'gold' ? c.goldSoft : def.tone === 'accent' ? c.accentSoft : c.surfaceSunk;
  const isPair = def.key === 'bestDuo' || def.key === 'biggestMarginWin';
  const href = top.href?.startsWith('/players/') ? top.href.split('/')[2] : null;

  return (
    <Card style={{ gap: 14 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <View style={{ width: 34, height: 34, borderRadius: 10, backgroundColor: chip, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name={def.icon} size={18} color={tint} strokeWidth={1.9} />
        </View>
        <Text variant="label" style={{ flex: 1 }}>
          {def.title}
        </Text>
      </View>

      <Pressable
        disabled={!href}
        accessibilityRole={href ? 'button' : undefined}
        accessibilityLabel={`${def.title}: ${top.label}, ${top.value}${def.unit}`}
        onPress={() => href && router.push({ pathname: '/player/[id]', params: { id: href } })}
        style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}
      >
        {!isPair && def.key === 'highestElo' && top.id === topperId ? (
          <LaurelFrame size={42}>
            <Avatar name={top.label} size={42} ring={c.gold} />
          </LaurelFrame>
        ) : !isPair ? (
          <View>
            <Avatar name={top.label} size={44} />
            <View style={{ position: 'absolute', right: -7, bottom: -9 }}>
              <Medal rank={1} size={18} />
            </View>
          </View>
        ) : (
          <Medal rank={1} size={24} />
        )}
        <View style={{ flex: 1, gap: 2 }}>
          <Text variant="bodyStrong" numberOfLines={2}>
            {top.label}
          </Text>
          <Text variant="caption" numberOfLines={2}>
            {top.detail}
          </Text>
        </View>
        <Text variant="figure" color={def.tone === 'gold' ? c.gold : c.ink}>
          {top.value}
          <Text variant="caption" color={c.muted} style={{ letterSpacing: 0 }}>
            {def.unit}
          </Text>
        </Text>
      </Pressable>

      {rest.length ? (
        <View style={{ borderTopWidth: 1, borderTopColor: c.line, paddingTop: 6 }}>
          {rest.slice(0, 2).map((e, i) => (
            <View key={e.id + i} style={{ flexDirection: 'row', alignItems: 'center', minHeight: 34, gap: 10 }}>
              <Text variant="mono" color={c.faint} style={{ width: 20 }}>
                {String(i + 2).padStart(2, '0')}
              </Text>
              <Text variant="body" numberOfLines={1} style={{ flex: 1, fontSize: 14 }}>
                {e.label}
              </Text>
              <Text variant="mono" color={c.inkSoft}>
                {e.value}
                {def.unit.trim() === '%' ? '%' : ''}
              </Text>
            </View>
          ))}
        </View>
      ) : null}
    </Card>
  );
}
