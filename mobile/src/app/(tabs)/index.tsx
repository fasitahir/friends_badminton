import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, View, useWindowDimensions } from 'react-native';
import { Crown, LaurelMark } from '@/components/Awards';
import { CourtLines, Wordmark } from '@/components/Brand';
import { Leaderboard, type BoardRow } from '@/components/Leaderboard';
import { SessionRow } from '@/components/SessionRow';
import { Avatar } from '@/components/ui/Avatar';
import { Card } from '@/components/ui/Card';
import { Icon } from '@/components/ui/Icon';
import { IconButton, Screen, SectionTitle } from '@/components/ui/Screen';
import { Chips, Segmented } from '@/components/ui/Segmented';
import { EmptyState, ErrorState, LoadingBlocks } from '@/components/ui/States';
import { FormPills } from '@/components/ui/Stats';
import { Text } from '@/components/ui/Text';
import { computeMonthlyEntries, currentMonthKey } from '@/lib/core/monthly';
import { useLeague } from '@/lib/data';
import { decidedSets, monthsWithPlay } from '@/lib/derive';
import { monthLabel, monthShort, pct, sets } from '@/lib/format';
import { tierFor } from '@/lib/tiers';
import { useTheme } from '@/providers/ThemeProvider';
import { fonts } from '@/theme/tokens';

type Mode = 'month' | 'all' | 'elo';

export default function Home() {
  const { c } = useTheme();
  const { width } = useWindowDimensions();
  const { league, summaries, isLoading, error, refetch, refresh } = useLeague();
  const now = currentMonthKey();
  const [mode, setMode] = useState<Mode>('month');
  const [month, setMonth] = useState(now);

  const view = useMemo(() => {
    if (!league) return null;
    const months = Array.from(new Set([now, ...monthsWithPlay(league.matches)]));
    const active = [...summaries.values()].filter((s) => !s.player.is_temporary && !s.player.has_left);

    const thisMonth = computeMonthlyEntries(league.players, league.matches, now);
    const leader = thisMonth.find((e) => e.sets_played >= 5) ?? thisMonth[0] ?? null;
    const eloLeader = [...active].sort((a, b) => b.player.elo_rating - a.player.elo_rating)[0] ?? null;

    let rows: BoardRow[] = [];
    if (mode === 'month') {
      rows = computeMonthlyEntries(league.players, league.matches, month).map((e) => ({
        id: e.player_id,
        name: e.player.name,
        value: pct(e.win_rate),
        sub: `${sets(e.sets_won)} won · ${sets(e.sets_lost)} lost`,
        meter: e.win_rate / 100,
      }));
    } else if (mode === 'all') {
      rows = active
        .filter((s) => s.played > 0)
        .sort((a, b) => b.winRate - a.winRate || b.won - a.won)
        .map((s) => ({
          id: s.player.id,
          name: s.player.name,
          value: pct(s.winRate),
          sub: `${s.won} won · ${s.lost} lost · ${s.played} sets`,
          meter: s.winRate / 100,
        }));
    } else {
      const top = eloLeader?.player.elo_rating ?? 1;
      rows = [...active]
        .sort((a, b) => b.player.elo_rating - a.player.elo_rating)
        .map((s) => ({
          id: s.player.id,
          name: s.player.name,
          value: String(Math.round(s.player.elo_rating)),
          sub: `${tierFor(s.player.elo_rating).label} · peak ${s.peakElo}`,
          meter: s.player.elo_rating / top,
        }));
    }

    const monthSessions = league.sessions.filter((s) => s.date.startsWith(now)).length;
    return {
      months,
      rows,
      leader,
      leaderSummary: leader ? summaries.get(leader.player_id) : undefined,
      eloLeader,
      totalSets: decidedSets(league.matches).length,
      monthSessions,
      recent: league.sessions.slice(0, 3),
    };
  }, [league, summaries, mode, month, now]);

  const heroInk = c.scheme === 'dark' ? c.ink : c.bg;
  const heroMuted = c.scheme === 'dark' ? c.muted : '#B7AFA4';

  return (
    <Screen withTabBar onRefresh={refresh}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Wordmark />
        <IconButton icon="settings" label="Settings" onPress={() => router.push('/settings')} />
      </View>

      {isLoading ? (
        <LoadingBlocks />
      ) : error || !view ? (
        <ErrorState message={error?.message} onRetry={() => refetch()} />
      ) : (
        <>
          {/* Hero: the month's leader on a hairline court */}
          <Card tone="ink" style={{ padding: 20, gap: 18, minHeight: 210 }}>
            <CourtLines width={Math.min(width - 40, 420) * 0.56} height={210} color={heroInk} opacity={0.07} />
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: c.accent }} />
              <Text variant="label" color={heroMuted}>
                {monthLabel(now)} · Live
              </Text>
            </View>
            {view.leader && view.leaderSummary ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Leading ${monthLabel(now)}: ${view.leader.player.name}, ${pct(view.leader.win_rate)} win rate`}
                onPress={() => router.push({ pathname: '/player/[id]', params: { id: view.leader!.player_id } })}
                style={{ gap: 14 }}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  <View style={{ paddingTop: 10 }}>
                    <View style={{ position: 'absolute', top: -2, left: 11, zIndex: 1 }}>
                      <Crown size={22} jewel={c.accent} />
                    </View>
                    <Avatar name={view.leader.player.name} size={44} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text variant="caption" color={heroMuted}>
                      Leading the month
                    </Text>
                    <Text variant="heading" color={heroInk} numberOfLines={1} style={{ fontFamily: fonts.displayBold }}>
                      {view.leader.player.name}
                    </Text>
                  </View>
                  <Icon name="chevron" size={20} color={heroMuted} />
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' }}>
                  <View>
                    <Text variant="figureXL" color={heroInk}>
                      {view.leader.win_rate.toFixed(0)}
                      <Text variant="figure" color={heroMuted}>
                        %
                      </Text>
                    </Text>
                    <Text variant="mono" color={heroMuted}>
                      {sets(view.leader.sets_won)} of {sets(view.leader.sets_played)} sets won
                    </Text>
                  </View>
                  <FormPills form={view.leaderSummary.form} size={20} />
                </View>
              </Pressable>
            ) : (
              <View style={{ gap: 6 }}>
                <Text variant="title" color={heroInk}>
                  No sets yet this month
                </Text>
                <Text variant="caption" color={heroMuted}>
                  The first session of {monthLabel(now).split(' ')[0]} will start the race.
                </Text>
              </View>
            )}
          </Card>

          {/* Three quiet figures */}
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Figure label="Sessions" value={String(league!.sessions.length)} sub={`${view.monthSessions} this month`} />
            <Figure label="Sets" value={String(view.totalSets)} sub="recorded" />
            <Figure
              label="Top Elo"
              value={view.eloLeader ? String(Math.round(view.eloLeader.player.elo_rating)) : '—'}
              sub={view.eloLeader?.player.name.split(' ')[0] ?? ''}
              gold
              onPress={view.eloLeader ? () => router.push({ pathname: '/player/[id]', params: { id: view.eloLeader!.player.id } }) : undefined}
            />
          </View>

          {/* Standings */}
          <View style={{ gap: 14 }}>
            <SectionTitle title="Standings" />
            <Segmented<Mode>
              value={mode}
              onChange={setMode}
              options={[
                { value: 'month', label: 'Month' },
                { value: 'all', label: 'All time' },
                { value: 'elo', label: 'Elo' },
              ]}
            />
            {mode === 'month' ? (
              <Chips
                value={month}
                onChange={setMonth}
                options={view.months.map((m) => ({
                  value: m,
                  label: m === now ? 'This month' : `${monthShort(m)} ${m.slice(2, 4)}`,
                }))}
              />
            ) : null}
            {view.rows.length ? (
              <Leaderboard rows={view.rows} gold={mode === 'elo'} />
            ) : (
              <EmptyState icon="shuttle" title="No sets in this month" body="Standings appear after the first recorded set." />
            )}
          </View>

          {/* Recent sessions */}
          <View style={{ gap: 6 }}>
            <SectionTitle
              title="Recent sessions"
              action={
                <Pressable accessibilityRole="link" hitSlop={10} onPress={() => router.navigate('/sessions')}>
                  <Text variant="bodyMedium" color={c.accent}>
                    See all
                  </Text>
                </Pressable>
              }
            />
            <View style={{ marginTop: 8 }}>
              {view.recent.map((s) => (
                <SessionRow key={s.id} session={s} matches={league!.matches} />
              ))}
            </View>
          </View>
        </>
      )}
    </Screen>
  );
}

function Figure({ label, value, sub, gold, onPress }: { label: string; value: string; sub: string; gold?: boolean; onPress?: () => void }) {
  const { c } = useTheme();
  return (
    <Pressable
      disabled={!onPress}
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={`${label}: ${value}, ${sub}`}
      onPress={onPress}
      style={({ pressed }) => ({
        flex: 1,
        padding: 14,
        gap: 4,
        borderRadius: 16,
        backgroundColor: gold ? c.goldSoft : c.surface,
        borderWidth: gold ? 0 : 1,
        borderColor: c.line,
        opacity: pressed ? 0.85 : 1,
      })}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Text variant="label" color={gold ? c.gold : c.muted}>
          {label}
        </Text>
        {gold ? <LaurelMark size={20} /> : null}
      </View>
      <Text variant="figure" color={gold ? c.gold : c.ink} numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Text>
      <Text variant="caption" numberOfLines={1} color={gold ? c.gold : c.muted} style={{ fontSize: 12 }}>
        {sub}
      </Text>
    </Pressable>
  );
}
