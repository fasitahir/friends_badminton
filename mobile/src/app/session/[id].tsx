import { useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Alert, Pressable, View } from 'react-native';
import { sessionCounts } from '@/components/SessionRow';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Form';
import { ApiError, deleteMatch } from '@/lib/api';
import { confirm } from '@/lib/confirm';
import type { LeagueMatch } from '@/lib/data';
import { flushOutbox, outbox, useOutbox } from '@/lib/outbox';
import { useAuth } from '@/providers/AuthProvider';
import { Icon } from '@/components/ui/Icon';
import { PageHeader, Screen, SectionTitle } from '@/components/ui/Screen';
import { EmptyState, ErrorState, LoadingBlocks } from '@/components/ui/States';
import { Text } from '@/components/ui/Text';
import type { PairWithPlayers } from '@/lib/core/types';
import { useLeague } from '@/lib/data';
import { firstName, longDate, signed } from '@/lib/format';
import { useTheme } from '@/providers/ThemeProvider';
import { fonts, radius } from '@/theme/tokens';

export default function SessionScreen() {
  const { id: routeId } = useLocalSearchParams<{ id: string }>();
  useOutbox(); // re-render when a session saved offline gets its real id
  const id = outbox.resolveSession(routeId);
  const { c } = useTheme();
  const { league, isLoading, error, refetch, refresh } = useLeague();
  const { token, signOut } = useAuth();
  const queryClient = useQueryClient();
  const [deleting, setDeleting] = useState<string | null>(null);

  const remove = async (m: LeagueMatch, n: number) => {
    if (!token) return;
    if (m.pending?.kind === 'match') {
      // Never reached the server: nothing to roll back.
      if (await confirm(`Delete match ${n}?`, 'It has not been uploaded yet, so it is simply removed.')) outbox.remove(m.pending.ref);
      return;
    }
    const ok = await confirm(`Delete match ${n}?`, 'Its sets are removed and everyone\'s Elo is rolled back. This cannot be undone.');
    if (!ok) return;
    setDeleting(m.id);
    try {
      // Drop any edit of it still waiting to upload; the match is going away.
      if (m.pending?.kind === 'edit') outbox.remove(m.pending.ref);
      await deleteMatch(token, m.id);
      await queryClient.invalidateQueries({ queryKey: ['league'] });
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) await signOut();
      Alert.alert('Could not delete', err instanceof Error ? err.message : 'Try again.');
    } finally {
      setDeleting(null);
    }
  };

  const data = useMemo(() => {
    if (!league) return null;
    const session = league.sessions.find((s) => s.id === id);
    if (!session) return null;
    // Oldest first, so match numbers read in the order they were played.
    const matches = league.matches.filter((m) => m.session_id === id).reverse();
    return { session, matches, counts: sessionCounts(id, league.matches) };
  }, [league, id]);

  if (isLoading || error || !data) {
    return (
      <Screen>
        <PageHeader back title="" />
        {isLoading ? (
          <LoadingBlocks />
        ) : error ? (
          <ErrorState message={error.message} onRetry={() => refetch()} />
        ) : (
          <EmptyState icon="calendar" title="Session not found" />
        )}
      </Screen>
    );
  }

  const { session, matches, counts } = data;

  return (
    <Screen onRefresh={refresh}>
      <PageHeader back eyebrow={longDate(session.date)} title={session.name} />

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        <Pill icon="layers" text={`${matches.length} matches`} />
        <Pill icon="shuttle" text={`${counts.sets} sets`} />
        <Pill icon="players" text={`${counts.players} players`} />
      </View>

      {token ? (
        <Button label="Record match" icon="whistle" onPress={() => router.push({ pathname: '/record', params: { session: session.id } })} />
      ) : null}

      {session.notes ? (
        <Card tone="sunk" style={{ flexDirection: 'row', gap: 12 }}>
          <Icon name="note" size={20} color={c.muted} />
          <Text variant="body" style={{ flex: 1 }} color={c.inkSoft}>
            {session.notes}
          </Text>
        </Card>
      ) : null}

      {matches.length ? (
        matches.map((m, i) => (
          <View key={m.id} style={{ gap: 10 }}>
            <SectionTitle
              title={`Match ${String(i + 1).padStart(2, '0')}${m.team1 && m.team2 ? ` · ${m.team1.name} v ${m.team2.name}` : ''}`}
              action={
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  {m.pending ? (
                    <View accessible accessibilityLabel="Saved on this phone, uploads when online">
                      <Icon name="clock" size={14} color={c.faint} />
                    </View>
                  ) : null}
                  {m.best_of > 1 ? <Text variant="label">Best of {m.best_of}</Text> : null}
                  {token ? (
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`Edit match ${i + 1}: add a set or fix a score`}
                      onPress={() => router.push({ pathname: '/record', params: { session: session.id, match: m.id } })}
                      hitSlop={8}
                      style={({ pressed }) => ({ width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? c.surfaceSunk : 'transparent' })}
                    >
                      <Icon name="edit" size={17} color={c.inkSoft} />
                    </Pressable>
                  ) : null}
                  {token ? (
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`Delete match ${i + 1}`}
                      disabled={deleting === m.id}
                      onPress={() => remove(m, i + 1)}
                      hitSlop={8}
                      style={({ pressed }) => ({ width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? c.lossSoft : 'transparent', opacity: deleting === m.id ? 0.4 : 1 })}
                    >
                      <Icon name="trash" size={18} color={c.loss} />
                    </Pressable>
                  ) : null}
                </View>
              }
            />
            <Card style={{ padding: 0, gap: 0, overflow: 'hidden' }}>
              {m.games.length ? (
                m.games.map((g, gi) => {
                  const p1Won = g.winning_pair_id === g.pair1_id;
                  const p2Won = g.winning_pair_id === g.pair2_id;
                  return (
                    <View key={g.id} style={{ padding: 14, gap: 10, borderTopWidth: gi ? 1 : 0, borderTopColor: c.line }}>
                      <Text variant="label" style={{ fontSize: 10 }}>
                        Set {g.game_number}
                      </Text>
                      <Side pair={g.pair1} score={g.pair1_score} won={p1Won} change={g.pair1_elo_change} />
                      <Side pair={g.pair2} score={g.pair2_score} won={p2Won} change={g.pair2_elo_change} />
                    </View>
                  );
                })
              ) : (
                <Text variant="caption" style={{ padding: 14 }}>
                  No sets recorded for this match.
                </Text>
              )}
            </Card>
            {m.pending && m.pending.status !== 'pending' ? <ReviewLine match={m} /> : null}
          </View>
        ))
      ) : (
        <EmptyState icon="shuttle" title="No matches recorded" body="Matches added on the website appear here." />
      )}
    </Screen>
  );
}

/** One quiet line under a waiting match the server could not take as-is. */
function ReviewLine({ match }: { match: LeagueMatch }) {
  const { c } = useTheme();
  const { token } = useAuth();
  const queryClient = useQueryClient();
  const item = match.pending!;
  const isDuplicate = item.status === 'duplicate' && item.kind === 'match';
  const by = item.kind === 'match' ? item.duplicate?.recordedBy : null;
  const text = isDuplicate
    ? `${by ? `${by} already recorded` : 'Already recorded:'} this exact match.`
    : (item.error ?? (item.kind === 'edit' ? 'Could not save these changes.' : 'Could not upload this match.'));
  const link = (label: string, onPress: () => void, color: string) => (
    <Pressable accessibilityRole="button" hitSlop={10} onPress={onPress}>
      <Text variant="bodyMedium" style={{ fontSize: 13 }} color={color}>
        {label}
      </Text>
    </Pressable>
  );
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 4 }}>
      <Text variant="caption" style={{ flex: 1, fontSize: 12 }}>
        {text}
      </Text>
      {isDuplicate
        ? link(
            'Keep both',
            async () => {
              outbox.keepAnyway(item.ref);
              if (await flushOutbox(token)) queryClient.invalidateQueries({ queryKey: ['league'] });
            },
            c.ink,
          )
        : null}
      {link('Discard', () => outbox.remove(item.ref), c.loss)}
    </View>
  );
}

function Pill({ icon, text }: { icon: React.ComponentProps<typeof Icon>['name']; text: string }) {
  const { c } = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, minHeight: 34, borderRadius: radius.pill, backgroundColor: c.surfaceSunk }}>
      <Icon name={icon} size={15} color={c.muted} />
      <Text variant="caption" color={c.inkSoft} style={{ fontSize: 13 }}>
        {text}
      </Text>
    </View>
  );
}

function Side({ pair, score, won, change }: { pair: PairWithPlayers | null; score: number; won: boolean; change: number | null }) {
  const { c } = useTheme();
  const people = [pair?.player1, pair?.player2].filter(Boolean) as NonNullable<PairWithPlayers['player1']>[];
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      <View style={{ width: 4, alignSelf: 'stretch', borderRadius: 2, backgroundColor: won ? c.accent : 'transparent' }} />
      <View style={{ flex: 1, flexDirection: 'row', flexWrap: 'wrap' }}>
        {people.map((p, i) => (
          <Pressable
            key={p.id}
            accessibilityRole="link"
            onPress={() => router.push({ pathname: '/player/[id]', params: { id: p.id } })}
            hitSlop={6}
          >
            <Text variant={won ? 'bodyStrong' : 'body'} color={won ? c.ink : c.muted}>
              {firstName(p.name)}
              {i < people.length - 1 ? ' & ' : ''}
            </Text>
          </Pressable>
        ))}
      </View>
      {change != null ? (
        <Text variant="mono" style={{ fontSize: 12 }} color={change >= 0 ? c.win : c.loss}>
          {signed(change)}
        </Text>
      ) : null}
      <Text style={{ fontFamily: fonts.displayBold, fontSize: 24, minWidth: 34, textAlign: 'right', fontVariant: ['tabular-nums'] }} color={won ? c.ink : c.faint}>
        {score}
      </Text>
    </View>
  );
}
