import { useMemo, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { Avatar } from '@/components/ui/Avatar';
import { Card } from '@/components/ui/Card';
import { Icon } from '@/components/ui/Icon';
import { PageHeader, Screen, SectionTitle } from '@/components/ui/Screen';
import { Segmented } from '@/components/ui/Segmented';
import { EmptyState, ErrorState, LoadingBlocks } from '@/components/ui/States';
import { Meter } from '@/components/ui/Stats';
import { Text } from '@/components/ui/Text';
import { computeAllPairStats, computeAllPlayerStats, computeHeadToHead } from '@/lib/core/analytics';
import type { Player } from '@/lib/core/types';
import { useLeague } from '@/lib/data';
import { firstName, pct, sets } from '@/lib/format';
import { useTheme } from '@/providers/ThemeProvider';
import { fonts, radius } from '@/theme/tokens';

type Tab = 'h2h' | 'duos' | 'rates';

export default function Stats() {
  const { league, isLoading, error, refetch, refresh } = useLeague();
  const [tab, setTab] = useState<Tab>('h2h');

  const regulars = useMemo(
    () => (league?.players ?? []).filter((p) => !p.is_temporary && !p.has_left).sort((a, b) => b.elo_rating - a.elo_rating),
    [league],
  );

  return (
    <Screen withTabBar onRefresh={refresh}>
      <PageHeader eyebrow="Who beats whom" title="Stats" />
      <Segmented<Tab>
        value={tab}
        onChange={setTab}
        options={[
          { value: 'h2h', label: 'Head to head' },
          { value: 'duos', label: 'Duos' },
          { value: 'rates', label: 'Win rates' },
        ]}
      />
      {isLoading ? (
        <LoadingBlocks />
      ) : error || !league ? (
        <ErrorState message={error?.message} onRetry={() => refetch()} />
      ) : tab === 'h2h' ? (
        <HeadToHead players={regulars} />
      ) : tab === 'duos' ? (
        <Duos />
      ) : (
        <WinRates players={regulars} />
      )}
    </Screen>
  );
}

function PlayerPicker({ players, value, onChange, exclude, label }: { players: Player[]; value: string | null; onChange: (id: string) => void; exclude?: string | null; label: string }) {
  const { c } = useTheme();
  return (
    <View style={{ gap: 8 }}>
      <Text variant="label">{label}</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20 }} contentContainerStyle={{ gap: 10, paddingHorizontal: 20 }}>
        {players
          .filter((p) => p.id !== exclude)
          .map((p) => {
            const active = p.id === value;
            return (
              <Pressable
                key={p.id}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                accessibilityLabel={p.name}
                onPress={() => onChange(p.id)}
                style={{ alignItems: 'center', gap: 6, width: 62, opacity: value && !active ? 0.55 : 1 }}
              >
                <Avatar name={p.name} size={48} ring={active ? c.accent : undefined} />
                <Text variant="caption" numberOfLines={1} color={active ? c.ink : c.muted} style={{ fontFamily: active ? fonts.bodySemibold : fonts.body, fontSize: 12 }}>
                  {firstName(p.name)}
                </Text>
              </Pressable>
            );
          })}
      </ScrollView>
    </View>
  );
}

function HeadToHead({ players }: { players: Player[] }) {
  const { c } = useTheme();
  const { league } = useLeague();
  const [aId, setA] = useState<string | null>(players[0]?.id ?? null);
  const [bId, setB] = useState<string | null>(players[1]?.id ?? null);
  const a = players.find((p) => p.id === aId) ?? null;
  const b = players.find((p) => p.id === bId) ?? null;

  const result = useMemo(() => {
    if (!a || !b || !league) return null;
    const h2h = computeHeadToHead(a, b, league.matches);
    const together = computeAllPairStats(league.players, league.matches).find(
      (p) => (p.player1?.id === a.id && p.player2?.id === b.id) || (p.player1?.id === b.id && p.player2?.id === a.id),
    );
    return { h2h, together };
  }, [a, b, league]);

  return (
    <View style={{ gap: 20 }}>
      <PlayerPicker label="Player one" players={players} value={aId} onChange={(id) => (id === bId ? (setB(aId), setA(id)) : setA(id))} />
      <PlayerPicker label="Player two" players={players} value={bId} exclude={aId} onChange={setB} />

      {a && b && result ? (
        <>
          <Card style={{ padding: 20, gap: 18 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Side name={a.name} wins={result.h2h.playerAWins} align="left" lead={result.h2h.playerAWins > result.h2h.playerBWins} />
              <View style={{ width: 44, height: 44, borderRadius: 22, borderWidth: 1, borderColor: c.lineStrong, alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ fontFamily: fonts.monoMedium, fontSize: 12 }} color={c.muted}>
                  VS
                </Text>
              </View>
              <Side name={b.name} wins={result.h2h.playerBWins} align="right" lead={result.h2h.playerBWins > result.h2h.playerAWins} />
            </View>
            {result.h2h.timesFaced > 0 ? (
              <>
                <View style={{ flexDirection: 'row', height: 10, borderRadius: 5, overflow: 'hidden', gap: 3 }}>
                  <View style={{ flex: Math.max(result.h2h.playerAWins, 0.001), backgroundColor: c.accent }} />
                  <View style={{ flex: Math.max(result.h2h.playerBWins, 0.001), backgroundColor: c.ink }} />
                </View>
                <Text variant="caption" align="center">
                  Faced each other in {sets(result.h2h.timesFaced)} sets · {firstName(a.name)} wins {pct(result.h2h.playerAWinRate)}
                </Text>
              </>
            ) : (
              <Text variant="caption" align="center">
                These two haven&apos;t been on opposite sides of the net yet.
              </Text>
            )}
          </Card>

          <Card tone="sunk" style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
            <Icon name="duo" size={24} color={c.inkSoft} />
            <View style={{ flex: 1 }}>
              <Text variant="bodyStrong">As partners</Text>
              <Text variant="caption">
                {result.together && result.together.setsPlayed > 0
                  ? `${sets(result.together.wins)} won · ${sets(result.together.losses)} lost together`
                  : 'Never paired up'}
              </Text>
            </View>
            {result.together && result.together.setsPlayed > 0 ? <Text variant="figureSm">{pct(result.together.winRate)}</Text> : null}
          </Card>

          {result.h2h.sets.length ? (
            <View style={{ gap: 4 }}>
              <SectionTitle title="Recent meetings" />
              <View style={{ marginTop: 8 }}>
                {result.h2h.sets.slice(0, 6).map((s) => {
                  const aIn1 = s.pair1.player1_id === a.id || s.pair1.player2_id === a.id;
                  const aScore = aIn1 ? s.pair1_score : s.pair2_score;
                  const bScore = aIn1 ? s.pair2_score : s.pair1_score;
                  const aWon = s.winning_pair_id === (aIn1 ? s.pair1.id : s.pair2.id);
                  return (
                    <View key={s.id} style={{ flexDirection: 'row', alignItems: 'center', minHeight: 48, borderBottomWidth: 1, borderBottomColor: c.line, gap: 12 }}>
                      <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: aWon ? c.accent : c.ink }} />
                      <Text variant="bodyMedium" style={{ flex: 1 }}>
                        {aWon ? firstName(a.name) : firstName(b.name)} won
                      </Text>
                      <Text variant="mono" style={{ fontSize: 15 }}>
                        {aScore}–{bScore}
                      </Text>
                    </View>
                  );
                })}
              </View>
            </View>
          ) : null}
        </>
      ) : null}
    </View>
  );
}

function Side({ name, wins, align, lead }: { name: string; wins: number; align: 'left' | 'right'; lead: boolean }) {
  const { c } = useTheme();
  return (
    <View style={{ flex: 1, alignItems: align === 'left' ? 'flex-start' : 'flex-end', gap: 8 }}>
      <Avatar name={name} size={44} ring={lead ? (align === 'left' ? c.accent : c.ink) : undefined} />
      <Text variant="bodyStrong" numberOfLines={1}>
        {firstName(name)}
      </Text>
      <Text variant="figure" color={align === 'left' ? c.accent : c.ink}>
        {sets(wins)}
      </Text>
    </View>
  );
}

function Duos() {
  const { c } = useTheme();
  const { league } = useLeague();
  const duos = useMemo(
    () =>
      computeAllPairStats(league!.players, league!.matches)
        .filter((d) => d.player1 && d.player2 && !d.player1.is_temporary && !d.player2.is_temporary && d.setsPlayed >= 5)
        .slice(0, 15),
    [league],
  );
  if (!duos.length) return <EmptyState icon="duo" title="Not enough doubles yet" body="Duos show up after five sets together." />;
  return (
    <View style={{ gap: 2 }}>
      <Text variant="caption" style={{ marginBottom: 8 }}>
        Pairs with at least five sets together, best win rate first.
      </Text>
      {duos.map((d, i) => (
        <View key={`${d.player1.id}-${d.player2.id}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 66, borderBottomWidth: 1, borderBottomColor: c.line, paddingVertical: 10 }}>
          <Text variant="mono" color={c.faint} style={{ width: 22, textAlign: 'right' }}>
            {String(i + 1).padStart(2, '0')}
          </Text>
          <View style={{ width: 54, height: 38 }}>
            <View style={{ position: 'absolute', left: 0, top: 0 }}>
              <Avatar name={d.player1.name} size={34} />
            </View>
            <View style={{ position: 'absolute', left: 20, top: 4, borderRadius: 13, borderWidth: 2, borderColor: c.bg }}>
              <Avatar name={d.player2.name} size={30} />
            </View>
          </View>
          <View style={{ flex: 1, gap: 6 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
              <Text variant="bodyMedium" numberOfLines={1} style={{ flex: 1 }}>
                {firstName(d.player1.name)} & {firstName(d.player2.name)}
              </Text>
              <Text variant="figureSm" style={{ fontSize: 17 }}>
                {pct(d.winRate)}
              </Text>
            </View>
            <Meter value={d.winRate / 100} height={3} color={i === 0 ? c.accent : c.ink} />
            <Text variant="caption" style={{ fontSize: 12, lineHeight: 15 }}>
              {sets(d.wins)} won · {sets(d.losses)} lost
            </Text>
          </View>
        </View>
      ))}
    </View>
  );
}

function WinRates({ players }: { players: Player[] }) {
  const { c } = useTheme();
  const { league } = useLeague();
  const stats = useMemo(() => computeAllPlayerStats(players, league!.matches).filter((s) => s.setsPlayed > 0), [players, league]);
  if (!stats.length) return <EmptyState icon="percent" title="No sets yet" />;
  return (
    <View style={{ gap: 14 }}>
      <Text variant="caption">All-time set win rate. Sets with a guest count as half.</Text>
      {stats.map((s, i) => (
        <View key={s.player.id} style={{ gap: 6 }} accessible accessibilityLabel={`${s.player.name}, ${pct(s.winRate)}, ${sets(s.setsPlayed)} sets`}>
          <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' }}>
            <Text variant="bodyMedium">{s.player.name}</Text>
            <Text variant="mono" style={{ fontSize: 14 }}>
              {pct(s.winRate, 1)} <Text variant="mono" color={c.faint}>· {sets(s.setsPlayed)}</Text>
            </Text>
          </View>
          <View style={{ height: 14, borderRadius: radius.sm, backgroundColor: c.surfaceSunk, overflow: 'hidden', flexDirection: 'row' }}>
            <View style={{ width: `${s.winRate}%`, backgroundColor: i === 0 ? c.accent : c.inkSoft, borderRadius: radius.sm }} />
            <View style={{ position: 'absolute', left: '50%', top: 0, bottom: 0, width: 1, backgroundColor: c.bg, opacity: 0.8 }} />
          </View>
        </View>
      ))}
    </View>
  );
}
