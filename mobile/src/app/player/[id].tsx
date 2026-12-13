import { router, useLocalSearchParams } from 'expo-router';
import { useMemo } from 'react';
import { Pressable, View, useWindowDimensions } from 'react-native';
import { LaurelFrame, LaurelMark } from '@/components/Awards';
import { TierBadge } from '@/components/PlayerRow';
import { Avatar } from '@/components/ui/Avatar';
import { Card } from '@/components/ui/Card';
import { Icon } from '@/components/ui/Icon';
import { PageHeader, Screen, SectionTitle } from '@/components/ui/Screen';
import { EmptyState, ErrorState, LoadingBlocks } from '@/components/ui/States';
import { Dial, FormPills, Sparkline } from '@/components/ui/Stats';
import { Text } from '@/components/ui/Text';
import { computeBestPartners, computeToughestOpponents } from '@/lib/core/analytics';
import type { Player } from '@/lib/core/types';
import { useLeague } from '@/lib/data';
import { firstName, pct, sets, shortDate, signed } from '@/lib/format';
import { nextTier } from '@/lib/tiers';
import { useTheme } from '@/providers/ThemeProvider';
import { fonts, radius } from '@/theme/tokens';

export default function PlayerScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { c } = useTheme();
  const { width } = useWindowDimensions();
  const { league, summaries, topperId, isLoading, error, refetch, refresh } = useLeague();
  const s = summaries.get(id);

  const extra = useMemo(() => {
    if (!league || !s) return null;
    return {
      partners: computeBestPartners(id, league.players, league.matches).filter((p) => p.setsPlayed >= 3).slice(0, 3),
      rivals: computeToughestOpponents(id, league.players, league.matches).filter((p) => p.setsPlayed >= 3).slice(0, 3),
    };
  }, [league, s, id]);

  if (isLoading || error || !s || !extra) {
    return (
      <Screen>
        <PageHeader back title="" />
        {isLoading ? (
          <LoadingBlocks />
        ) : error ? (
          <ErrorState message={error.message} onRetry={() => refetch()} />
        ) : (
          <EmptyState icon="players" title="Player not found" />
        )}
      </Screen>
    );
  }

  const p = s.player;
  const elo = Math.round(p.elo_rating);
  const next = nextTier(p.elo_rating);
  const chartW = Math.min(width, 520) - 40 - 32;

  return (
    <Screen onRefresh={refresh}>
      <PageHeader back title="" />

      {/* Identity */}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16, marginTop: -28 }}>
        {p.id === topperId ? (
          <LaurelFrame size={72}>
            <Avatar name={p.name} size={72} ring={c.gold} />
          </LaurelFrame>
        ) : (
          <Avatar name={p.name} size={76} />
        )}
        <View style={{ flex: 1, gap: 6 }}>
          <Text variant="title" numberOfLines={2}>
            {p.name}
          </Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            <TierBadge elo={p.elo_rating} />
            {p.is_temporary ? <Chip label="Guest" /> : null}
            {p.has_left ? <Chip label="Former player" /> : null}
            {p.id === topperId ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.pill, backgroundColor: c.goldSoft }}>
                <LaurelMark size={16} />
                <Text style={{ fontFamily: fonts.bodySemibold, fontSize: 13 }} color={c.gold}>
                  All-time No. 1
                </Text>
              </View>
            ) : null}
          </View>
        </View>
      </View>

      {/* Elo dial */}
      <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 18, padding: 18 }}>
        <Dial progress={next ? next.progress : 1} size={128}>
          <Text variant="label" color={c.gold}>
            Elo
          </Text>
          <Text variant="figure" color={c.ink} style={{ fontSize: 32 }}>
            {elo}
          </Text>
        </Dial>
        <View style={{ flex: 1, gap: 12 }}>
          <Line label={next ? `To ${next.tier.label}` : 'Top tier'} value={next ? `${Math.max(0, next.tier.floor - elo)}` : 'Reached'} />
          <Line label="Peak" value={String(s.peakElo)} />
          <Line
            label="Last 10 sets"
            value={signed(s.recentDelta)}
            color={s.recentDelta > 0 ? c.win : s.recentDelta < 0 ? c.loss : c.ink}
          />
        </View>
      </Card>

      {/* Record */}
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Tile label="Sets" value={String(s.played)} />
        <Tile label="Won" value={String(s.won)} color={c.win} />
        <Tile label="Lost" value={String(s.lost)} color={c.loss} />
        <Tile label="Win %" value={s.played ? s.winRate.toFixed(0) : '—'} />
      </View>

      {/* Form */}
      {s.played ? (
        <Card style={{ gap: 14 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text variant="label">Form · last 5</Text>
            {s.winStreak >= 2 || s.lossStreak >= 2 ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Icon name={s.winStreak >= 2 ? 'flame' : 'snow'} size={16} color={s.winStreak >= 2 ? c.accent : c.muted} />
                <Text variant="caption" color={s.winStreak >= 2 ? c.accent : c.muted}>
                  {s.winStreak >= 2 ? `${s.winStreak} wins in a row` : `${s.lossStreak} losses in a row`}
                </Text>
              </View>
            ) : null}
          </View>
          <FormPills form={s.form} size={30} />
          <View style={{ gap: 6 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text variant="label">Elo trend</Text>
              <Text variant="mono" color={c.muted}>
                {Math.round(Math.min(...s.eloHistory))}–{Math.round(Math.max(...s.eloHistory))}
              </Text>
            </View>
            <Sparkline values={s.eloHistory} width={chartW} height={84} strokeWidth={2.2} />
          </View>
        </Card>
      ) : null}

      {extra.partners.length ? (
        <PeopleList title="Best partners" rows={extra.partners.map((x) => ({ player: x.partner, rate: x.winRate, played: x.setsPlayed }))} />
      ) : null}
      {extra.rivals.length ? (
        <PeopleList title="Toughest opponents" rows={extra.rivals.map((x) => ({ player: x.opponent, rate: x.winRate, played: x.setsPlayed }))} against />
      ) : null}

      {/* Recent sets */}
      {s.sets.length ? (
        <View>
          <SectionTitle title="Recent sets" />
          <View style={{ marginTop: 14 }}>
            {s.sets.slice(0, 12).map((set) => (
              <Pressable
                key={set.id}
                accessibilityRole="button"
                accessibilityLabel={`${set.won ? 'Won' : 'Lost'} ${set.myScore} to ${set.theirScore}`}
                onPress={() => router.push({ pathname: '/session/[id]', params: { id: set.sessionId } })}
                style={({ pressed }) => ({
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 12,
                  minHeight: 62,
                  paddingVertical: 8,
                  borderBottomWidth: 1,
                  borderBottomColor: c.line,
                  backgroundColor: pressed ? c.surfaceSunk : 'transparent',
                })}
              >
                <View
                  style={{
                    width: 30,
                    height: 30,
                    borderRadius: 8,
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: set.won ? c.winSoft : c.lossSoft,
                  }}
                >
                  <Text style={{ fontFamily: fonts.monoMedium, fontSize: 13 }} color={set.won ? c.win : c.loss}>
                    {set.won ? 'W' : 'L'}
                  </Text>
                </View>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text variant="bodyMedium" numberOfLines={1}>
                    {set.partner ? `with ${firstName(set.partner.name)} ` : ''}vs {set.opponents.map((o) => firstName(o.name)).join(' & ')}
                  </Text>
                  <Text variant="caption" numberOfLines={1} style={{ fontSize: 12 }}>
                    {shortDate(set.date)}
                    {set.sessionName ? ` · ${set.sessionName}` : ''}
                  </Text>
                </View>
                <View style={{ alignItems: 'flex-end', gap: 2 }}>
                  <Text variant="mono" style={{ fontSize: 15 }}>
                    {set.myScore}–{set.theirScore}
                  </Text>
                  {set.eloChange != null ? (
                    <Text variant="mono" style={{ fontSize: 12 }} color={set.eloChange >= 0 ? c.win : c.loss}>
                      {signed(set.eloChange)}
                    </Text>
                  ) : null}
                </View>
              </Pressable>
            ))}
          </View>
        </View>
      ) : (
        <EmptyState icon="shuttle" title="No sets yet" />
      )}
    </Screen>
  );
}

function Chip({ label }: { label: string }) {
  const { c } = useTheme();
  return (
    <View style={{ paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.pill, borderWidth: 1, borderColor: c.lineStrong }}>
      <Text variant="caption" style={{ fontSize: 13 }}>
        {label}
      </Text>
    </View>
  );
}

function Line({ label, value, color }: { label: string; value: string; color?: string }) {
  const { c } = useTheme();
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', borderBottomWidth: 1, borderBottomColor: c.line, paddingBottom: 8 }}>
      <Text variant="caption">{label}</Text>
      <Text variant="figureSm" color={color} style={{ fontSize: 18 }}>
        {value}
      </Text>
    </View>
  );
}

function Tile({ label, value, color }: { label: string; value: string; color?: string }) {
  const { c } = useTheme();
  return (
    <View style={{ flex: 1, paddingVertical: 12, paddingHorizontal: 10, borderRadius: radius.md, backgroundColor: c.surface, borderWidth: 1, borderColor: c.line, gap: 2 }}>
      <Text variant="label" style={{ fontSize: 10 }}>
        {label}
      </Text>
      <Text variant="figureSm" color={color} numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Text>
    </View>
  );
}

function PeopleList({ title, rows, against }: { title: string; rows: { player: Player; rate: number; played: number }[]; against?: boolean }) {
  const { c } = useTheme();
  return (
    <View>
      <SectionTitle title={title} />
      <View style={{ marginTop: 14 }}>
        {rows.map((r) => (
          <Pressable
            key={r.player.id}
            accessibilityRole="button"
            accessibilityLabel={`${r.player.name}, ${pct(r.rate)} ${against ? 'win rate against' : 'win rate together'}`}
            onPress={() => router.push({ pathname: '/player/[id]', params: { id: r.player.id } })}
            style={({ pressed }) => ({
              flexDirection: 'row',
              alignItems: 'center',
              gap: 12,
              minHeight: 56,
              borderBottomWidth: 1,
              borderBottomColor: c.line,
              backgroundColor: pressed ? c.surfaceSunk : 'transparent',
            })}
          >
            <Avatar name={r.player.name} size={34} />
            <View style={{ flex: 1 }}>
              <Text variant="bodyMedium">{r.player.name}</Text>
              <Text variant="caption" style={{ fontSize: 12 }}>
                {sets(r.played)} sets {against ? 'against' : 'together'}
              </Text>
            </View>
            <Text variant="figureSm" style={{ fontSize: 17 }} color={against ? (r.rate < 50 ? c.loss : c.ink) : r.rate >= 50 ? c.win : c.ink}>
              {pct(r.rate)}
            </Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}
