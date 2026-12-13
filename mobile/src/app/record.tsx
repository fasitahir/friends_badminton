import { useQueryClient } from '@tanstack/react-query';
import * as Crypto from 'expo-crypto';
import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Avatar } from '@/components/ui/Avatar';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Form';
import { Icon } from '@/components/ui/Icon';
import { Screen } from '@/components/ui/Screen';
import { Segmented } from '@/components/ui/Segmented';
import { EmptyState, LoadingBlocks } from '@/components/ui/States';
import { Text } from '@/components/ui/Text';
import type { Player } from '@/lib/core/types';
import { useLeague, type LeagueMatch } from '@/lib/data';
import { firstName, longDate } from '@/lib/format';
import { flushOutbox, outbox } from '@/lib/outbox';
import { useAuth } from '@/providers/AuthProvider';
import { useTheme } from '@/providers/ThemeProvider';
import { fonts, radius } from '@/theme/tokens';

type Team = 'A' | 'B';
type Kind = 'doubles' | 'singles';
type SetDraft = { a: string[]; b: string[]; sa: string; sb: string };

const emptySet = (): SetDraft => ({ a: [], b: [], sa: '', sb: '' });

const haptic = (type: Haptics.NotificationFeedbackType) => {
  if (Platform.OS !== 'web') Haptics.notificationAsync(type).catch(() => {});
};

/**
 * Record one match. Teams belong to this match (a session can hold several
 * best-ofs with different teams), and each set names who played it, so pairs
 * can change from set to set.
 */
export default function RecordMatchRoute() {
  const params = useLocalSearchParams<{ session: string; match?: string }>();
  const { league } = useLeague();
  const sessionId = outbox.resolveSession(params.session);
  const match = params.match ? league?.matches.find((m) => m.id === params.match) : undefined;
  if (params.match && league && !match) {
    return (
      <Screen>
        <Header title="Edit match" />
        <EmptyState icon="shuttle" title="Match not found" body="It may have been deleted." />
      </Screen>
    );
  }
  if (params.match && !match) {
    return (
      <Screen>
        <Header title="Edit match" />
        <LoadingBlocks />
      </Screen>
    );
  }
  return <RecordMatch key={match?.id ?? 'new'} sessionId={sessionId} initial={match ? draftFrom(match) : undefined} editId={match?.id} />;
}

type Draft = { kind: Kind; ranked: boolean; bestOf: number; teamA: string[]; teamB: string[]; sets: SetDraft[] };

/**
 * Rebuild teams and sets from a saved match. Set 1 decides which pair is
 * Team A; later pairs join whichever team their players already belong to,
 * so rotating pairs land on the right side.
 */
function draftFrom(m: LeagueMatch): Draft {
  const ids = (p: { player1_id: string; player2_id: string | null } | null | undefined) =>
    p ? ([p.player1_id, p.player2_id].filter(Boolean) as string[]) : [];
  const A = new Set<string>();
  const B = new Set<string>();
  const sets: SetDraft[] = m.games.map((g, i) => {
    let a = ids(g.pair1);
    let b = ids(g.pair2);
    let sa = g.pair1_score;
    let sb = g.pair2_score;
    if (i > 0) {
      const aSide = a.filter((x) => A.has(x)).length + b.filter((x) => B.has(x)).length;
      const flipped = a.filter((x) => B.has(x)).length + b.filter((x) => A.has(x)).length;
      if (flipped > aSide) {
        [a, b] = [b, a];
        [sa, sb] = [sb, sa];
      }
    }
    a.forEach((x) => A.add(x));
    b.forEach((x) => B.add(x));
    return { a, b, sa: String(sa), sb: String(sb) };
  });
  const doubles = m.match_type ? m.match_type === 'doubles' : m.games.some((g) => !!g.pair1?.player2_id);
  const bestOf = Math.min(15, Math.max(1, m.best_of % 2 ? m.best_of : m.best_of + 1));
  return {
    kind: doubles ? 'doubles' : 'singles',
    ranked: m.is_ranked ?? true,
    bestOf: Math.max(bestOf, sets.length % 2 ? sets.length : sets.length + 1),
    teamA: [...A],
    teamB: [...B],
    sets: sets.length ? sets : [emptySet()],
  };
}

function RecordMatch({ sessionId, initial, editId }: { sessionId: string; initial?: Draft; editId?: string }) {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const { token } = useAuth();
  const { league, isLoading } = useLeague();

  const [kind, setKind] = useState<Kind>(initial?.kind ?? 'doubles');
  const [ranked, setRanked] = useState(initial?.ranked ?? true);
  const [bestOf, setBestOf] = useState(initial?.bestOf ?? 1);
  const [teamA, setTeamA] = useState<string[]>(initial?.teamA ?? []);
  const [teamB, setTeamB] = useState<string[]>(initial?.teamB ?? []);
  const [picking, setPicking] = useState<Team | null>(initial ? null : 'A');
  // Editing: open with an empty next set ready, the usual reason to edit.
  const [sets, setSets] = useState<SetDraft[]>(() => {
    if (!initial) return [emptySet()];
    return initial.sets.length < initial.bestOf ? [...initial.sets, emptySet()] : initial.sets;
  });
  const editing = !!editId;
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [duplicate, setDuplicate] = useState<{ ref: string; by: string | null } | null>(null);

  const session = league?.sessions.find((s) => s.id === sessionId);
  const size = kind === 'doubles' ? 2 : 1;
  const need = (bestOf + 1) / 2;

  // Who's played in this session first, then regulars by Elo, then guests.
  const roster = useMemo(() => {
    if (!league) return [] as Player[];
    const today = new Map<string, number>();
    for (const m of league.matches) {
      if (m.session_id !== sessionId) continue;
      for (const g of m.games) {
        for (const id of [g.pair1?.player1_id, g.pair1?.player2_id, g.pair2?.player1_id, g.pair2?.player2_id]) {
          if (id) today.set(id, (today.get(id) ?? 0) + 1);
        }
      }
    }
    return league.players
      .filter((p) => !p.has_left)
      .sort(
        (a, b) =>
          (today.get(b.id) ?? 0) - (today.get(a.id) ?? 0) ||
          Number(a.is_temporary) - Number(b.is_temporary) ||
          b.elo_rating - a.elo_rating,
      );
  }, [league, sessionId]);

  const byId = useMemo(() => new Map((league?.players ?? []).map((p) => [p.id, p])), [league]);

  // A team with exactly enough players plays every set; no need to pick them each time.
  const picksFor = (s: SetDraft) => ({
    a: teamA.length === size ? teamA : s.a.filter((id) => teamA.includes(id)),
    b: teamB.length === size ? teamB : s.b.filter((id) => teamB.includes(id)),
  });

  const parsed = sets.map((s, i) => {
    const p = picksFor(s);
    return { ...p, n: i + 1, sa: Number(s.sa), sb: Number(s.sb), filled: s.sa !== '' && s.sb !== '', started: s.sa !== '' || s.sb !== '' };
  });
  // A set with no score typed yet (like the spare one opened for the next set) isn't saved.
  const played = parsed.filter((s) => s.started);
  const winsA = parsed.filter((s) => s.filled && s.sa > s.sb).length;
  const winsB = parsed.filter((s) => s.filled && s.sb > s.sa).length;
  const decided = winsA >= need || winsB >= need;

  const problem = (() => {
    if (teamA.length < size) return `Team A needs ${size === 2 ? 'at least 2 players' : 'a player'}`;
    if (teamB.length < size) return `Team B needs ${size === 2 ? 'at least 2 players' : 'a player'}`;
    if (!played.length) return 'Enter the first score';
    const unpicked = played.find((s) => s.a.length !== size || s.b.length !== size);
    if (unpicked) return `Set ${unpicked.n}: choose who played`;
    const half = played.find((s) => !s.filled);
    if (half) return `Set ${half.n}: enter both scores`;
    if (played.some((s) => s.sa === s.sb)) return "A set can't end level";
    return null;
  })();

  const summary = (() => {
    if (problem) return problem;
    const lead = winsA === winsB ? null : winsA > winsB ? 'Team A' : 'Team B';
    const score = `${Math.max(winsA, winsB)}–${Math.min(winsA, winsB)}`;
    const verb = decided ? 'wins' : 'leads';
    const text = lead ? `${lead} ${verb} ${score}` : `Level at ${score}`;
    return ranked ? text : `${text} · friendly`;
  })();

  /** Tap a player: add to the team being picked (moving them from the other team), or remove. */
  const toggleMember = (id: string) => {
    if (!picking) return;
    const [mine, setMine, setOther] = picking === 'A' ? [teamA, setTeamA, setTeamB] : [teamB, setTeamB, setTeamA];
    if (mine.includes(id)) {
      setMine(mine.filter((x) => x !== id));
    } else {
      setOther((o) => o.filter((x) => x !== id));
      setMine([...mine, id]);
    }
  };

  const toggleSetPick = (i: number, team: Team, id: string) => {
    setSets((all) =>
      all.map((s, j) => {
        if (j !== i) return s;
        const cur = picksFor(s)[team === 'A' ? 'a' : 'b'];
        const next = cur.includes(id) ? cur.filter((x) => x !== id) : cur.length < size ? [...cur, id] : [...cur.slice(1), id];
        return team === 'A' ? { ...s, a: next } : { ...s, b: next };
      }),
    );
  };

  const changeBestOf = (delta: number) => {
    const next = Math.min(15, Math.max(1, bestOf + delta));
    setBestOf(next);
    setSets((s) => s.slice(0, next));
  };

  const finish = async () => {
    haptic(Haptics.NotificationFeedbackType.Success);
    await queryClient.invalidateQueries({ queryKey: ['league'] });
    leave();
  };

  const leave = () => {
    if (router.canGoBack()) router.back();
    else router.replace({ pathname: '/session/[id]', params: { id: sessionId } });
  };

  const save = async () => {
    if (problem || !token || !sessionId) return;
    setSaving(true);
    setError(null);
    const payload = {
      session_id: sessionId,
      match_type: kind,
      is_ranked: ranked,
      best_of: bestOf,
      sets: played.map((s) => ({ side1: s.a, side2: s.b, score1: s.sa, score2: s.sb })),
    };
    if (editId) {
      // Edits queue the same way: shown at once, uploaded when there's signal.
      const ref = outbox.editMatch(editId, payload);
      await flushOutbox(token);
      const item = outbox.find(ref);
      if (item?.status === 'failed') {
        haptic(Haptics.NotificationFeedbackType.Error);
        setError(item.error ?? 'Could not save the changes.');
        setSaving(false);
        return;
      }
      await finish();
      return;
    }
    // Saved on the phone first; uploads now if there's signal, by itself later if not.
    const ref = Crypto.randomUUID();
    outbox.add({ kind: 'match', ref, createdAt: new Date().toISOString(), status: 'pending', payload });
    await flushOutbox(token);
    const item = outbox.find(ref);
    if (item?.status === 'duplicate' && item.kind === 'match') {
      haptic(Haptics.NotificationFeedbackType.Warning);
      setDuplicate({ ref, by: item.duplicate?.recordedBy ?? null });
      setSaving(false);
      return;
    }
    if (item?.status === 'failed') {
      outbox.remove(ref);
      haptic(Haptics.NotificationFeedbackType.Error);
      setError(item.error ?? 'Could not save the match.');
      setSaving(false);
      return;
    }
    await finish();
  };

  const keepBoth = async () => {
    if (!duplicate) return;
    setSaving(true);
    outbox.keepAnyway(duplicate.ref);
    await flushOutbox(token);
    await finish();
  };

  const discard = () => {
    if (duplicate) outbox.remove(duplicate.ref);
    leave();
  };

  if (!token) {
    return (
      <Screen>
        <Header title="Record match" />
        <EmptyState icon="lock" title="Admins only" body="Sign in under Settings with your website login to record matches." />
        <Button label="Open Settings" tone="ink" onPress={() => router.replace('/settings')} />
      </Screen>
    );
  }

  if (isLoading || !league) {
    return (
      <Screen>
        <Header title="Record match" />
        <LoadingBlocks />
      </Screen>
    );
  }

  if (!session) {
    return (
      <Screen>
        <Header title="Record match" />
        <EmptyState icon="calendar" title="Session not found" />
      </Screen>
    );
  }

  const teamsReady = teamA.length >= size && teamB.length >= size;

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: c.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen contentStyle={{ paddingBottom: 150 + insets.bottom }}>
        <Header title={editing ? 'Edit match' : 'Record match'} eyebrow={`${session.name} · ${longDate(session.date)}`} />

        {/* Format */}
        <View style={{ gap: 14 }}>
          <Segmented<Kind>
            value={kind}
            onChange={setKind}
            options={[
              { value: 'doubles', label: 'Doubles' },
              { value: 'singles', label: 'Singles' },
            ]}
          />
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View style={{ flex: 1 }}>
              <Text variant="bodyMedium">Format</Text>
              <Text variant="caption">{bestOf === 1 ? 'A single set' : `First to ${need} sets`}</Text>
            </View>
            <Stepper value={bestOf === 1 ? 'One set' : `Best of ${bestOf}`} onMinus={() => changeBestOf(-2)} onPlus={() => changeBestOf(2)} minusDisabled={bestOf <= 1} plusDisabled={bestOf >= 15} />
          </View>
          <Pressable
            accessibilityRole="switch"
            accessibilityState={{ checked: ranked }}
            onPress={() => setRanked((r) => !r)}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48 }}
          >
            <View style={{ flex: 1 }}>
              <Text variant="bodyMedium">Counts for Elo</Text>
              <Text variant="caption">{ranked ? 'Ranked: ratings will move' : 'Friendly: ratings stay the same'}</Text>
            </View>
            <View style={{ width: 50, height: 30, borderRadius: 15, padding: 3, backgroundColor: ranked ? c.accent : c.lineStrong, alignItems: ranked ? 'flex-end' : 'flex-start' }}>
              <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: '#FFFFFF' }} />
            </View>
          </Pressable>
        </View>

        {/* Teams for this match */}
        <Card style={{ padding: 0, gap: 0, overflow: 'hidden' }}>
          <TeamRow label="Team A" tint={c.accent} ids={teamA} byId={byId} wins={winsA} active={picking === 'A'} onPress={() => setPicking(picking === 'A' ? null : 'A')} />
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16 }}>
            <View style={{ flex: 1, height: 1, backgroundColor: c.line }} />
            <Text style={{ fontFamily: fonts.monoMedium, fontSize: 11, letterSpacing: 1.4 }} color={c.faint}>
              NET
            </Text>
            <View style={{ flex: 1, height: 1, backgroundColor: c.line }} />
          </View>
          <TeamRow label="Team B" tint={c.ink} ids={teamB} byId={byId} wins={winsB} active={picking === 'B'} onPress={() => setPicking(picking === 'B' ? null : 'B')} />
        </Card>

        {picking ? (
          <View style={{ gap: 10 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <Text variant="label">Players for {picking === 'A' ? 'Team A' : 'Team B'}</Text>
              {teamsReady ? (
                <Pressable accessibilityRole="button" hitSlop={10} onPress={() => setPicking(null)}>
                  <Text variant="bodyMedium" color={c.accent}>
                    Done
                  </Text>
                </Pressable>
              ) : picking === 'A' && teamA.length >= size ? (
                <Pressable accessibilityRole="button" hitSlop={10} onPress={() => setPicking('B')}>
                  <Text variant="bodyMedium" color={c.accent}>
                    Next: Team B
                  </Text>
                </Pressable>
              ) : null}
            </View>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {roster.map((p) => {
                const inA = teamA.includes(p.id);
                const inB = teamB.includes(p.id);
                const mine = picking === 'A' ? inA : inB;
                const other = picking === 'A' ? inB : inA;
                const tint = picking === 'A' ? c.accent : c.ink;
                return (
                  <Pressable
                    key={p.id}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: mine }}
                    accessibilityLabel={`${p.name}${other ? `, on ${picking === 'A' ? 'Team B' : 'Team A'}` : ''}`}
                    onPress={() => toggleMember(p.id)}
                    style={({ pressed }) => ({
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 8,
                      minHeight: 44,
                      paddingLeft: 4,
                      paddingRight: 12,
                      borderRadius: radius.pill,
                      borderWidth: mine ? 2 : 1,
                      borderColor: mine ? tint : c.lineStrong,
                      backgroundColor: pressed ? c.surfaceSunk : c.surface,
                      opacity: other ? 0.4 : 1,
                    })}
                  >
                    <Avatar name={p.name} size={34} />
                    <Text variant="bodyMedium" style={{ fontSize: 14 }}>
                      {firstName(p.name)}
                    </Text>
                    {mine ? <Icon name="check" size={15} color={tint} strokeWidth={2.4} /> : null}
                  </Pressable>
                );
              })}
            </View>
          </View>
        ) : null}

        {/* Sets */}
        {teamsReady ? (
          <View style={{ gap: 12 }}>
            <Text variant="label">Sets</Text>
            {sets.map((s, i) => {
              const p = parsed[i];
              const aWon = p.filled && p.sa > p.sb;
              const bWon = p.filled && p.sb > p.sa;
              return (
                <Card key={i} style={{ gap: 12 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <Text variant="label" style={{ flex: 1 }}>
                      Set {i + 1}
                      {aWon ? ' · Team A' : bWon ? ' · Team B' : ''}
                    </Text>
                    {i > 0 ? (
                      <Pressable accessibilityRole="button" accessibilityLabel={`Remove set ${i + 1}`} hitSlop={8} onPress={() => setSets((all) => all.filter((_, j) => j !== i))} style={{ width: 32, height: 32, alignItems: 'center', justifyContent: 'center' }}>
                        <Icon name="close" size={16} color={c.muted} />
                      </Pressable>
                    ) : null}
                  </View>
                  <SetPicks team="A" members={teamA} picked={p.a} size={size} byId={byId} tint={c.accent} onToggle={(id) => toggleSetPick(i, 'A', id)} />
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                    <ScoreInput value={s.sa} won={aWon} tint={c.accent} label={`Set ${i + 1}, Team A score`} onChange={(v) => setSets((all) => all.map((x, j) => (j === i ? { ...x, sa: v } : x)))} />
                    <Text variant="figureSm" color={c.faint}>
                      –
                    </Text>
                    <ScoreInput value={s.sb} won={bWon} tint={c.ink} label={`Set ${i + 1}, Team B score`} onChange={(v) => setSets((all) => all.map((x, j) => (j === i ? { ...x, sb: v } : x)))} />
                  </View>
                  <SetPicks team="B" members={teamB} picked={p.b} size={size} byId={byId} tint={c.ink} onToggle={(id) => toggleSetPick(i, 'B', id)} />
                </Card>
              );
            })}
            {sets.length < bestOf && !decided ? (
              <Pressable
                accessibilityRole="button"
                onPress={() => setSets((all) => [...all, emptySet()])}
                style={({ pressed }) => ({
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                  minHeight: 48,
                  borderRadius: radius.md,
                  borderWidth: 1,
                  borderStyle: 'dashed',
                  borderColor: c.lineStrong,
                  backgroundColor: pressed ? c.surfaceSunk : 'transparent',
                })}
              >
                <Icon name="plus" size={18} color={c.inkSoft} />
                <Text variant="bodyMedium" color={c.inkSoft}>
                  Add set {sets.length + 1}
                </Text>
              </Pressable>
            ) : null}
          </View>
        ) : null}
      </Screen>

      {/* Sticky save bar */}
      <View
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          paddingHorizontal: 20,
          paddingTop: 12,
          paddingBottom: insets.bottom + 12,
          gap: 10,
          backgroundColor: c.tabBar,
          borderTopWidth: 1,
          borderTopColor: c.line,
        }}
      >
        {duplicate ? (
          <>
            <Text variant="caption" align="center" color={c.inkSoft}>
              {duplicate.by ? `${duplicate.by} already recorded` : 'This session already has'} this exact match.
            </Text>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <View style={{ flex: 1 }}>
                <Button label="Discard" tone="ghost" onPress={discard} />
              </View>
              <View style={{ flex: 1 }}>
                <Button label="Save anyway" tone="ink" onPress={keepBoth} loading={saving} />
              </View>
            </View>
          </>
        ) : (
          <>
            <Text variant="caption" align="center" color={error ? c.loss : c.muted}>
              {error ?? summary}
            </Text>
            <Button label={editing ? 'Save changes' : 'Save match'} icon="check" onPress={save} loading={saving} disabled={!!problem} />
          </>
        )}
      </View>
    </KeyboardAvoidingView>
  );
}

function Header({ title, eyebrow }: { title: string; eyebrow?: string }) {
  const { c } = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
      <View style={{ flex: 1, gap: 4 }}>
        {eyebrow ? (
          <Text variant="label" numberOfLines={1}>
            {eyebrow}
          </Text>
        ) : null}
        <Text variant="title">{title}</Text>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Close"
        onPress={() => (router.canGoBack() ? router.back() : router.replace('/sessions'))}
        style={({ pressed }) => ({ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? c.surfaceSunk : c.surface, borderWidth: 1, borderColor: c.line })}
      >
        <Icon name="close" size={20} />
      </Pressable>
    </View>
  );
}

function Stepper({ value, onMinus, onPlus, minusDisabled, plusDisabled }: { value: string; onMinus: () => void; onPlus: () => void; minusDisabled: boolean; plusDisabled: boolean }) {
  const { c } = useTheme();
  const btn = (icon: 'minus' | 'plus', onPress: () => void, disabled: boolean, label: string) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => ({ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? c.surfaceSunk : 'transparent', opacity: disabled ? 0.3 : 1 })}
    >
      <Icon name={icon} size={18} />
    </Pressable>
  );
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', borderRadius: radius.pill, borderWidth: 1, borderColor: c.lineStrong, backgroundColor: c.surface }}>
      {btn('minus', onMinus, minusDisabled, 'Fewer sets')}
      <Text variant="bodyStrong" style={{ minWidth: 86, textAlign: 'center' }} accessibilityLiveRegion="polite">
        {value}
      </Text>
      {btn('plus', onPlus, plusDisabled, 'More sets')}
    </View>
  );
}

function TeamRow({ label, tint, ids, byId, wins, active, onPress }: { label: string; tint: string; ids: string[]; byId: Map<string, Player>; wins: number; active: boolean; onPress: () => void }) {
  const { c } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label}: ${ids.map((id) => byId.get(id)?.name).join(', ') || 'no players yet'}. ${active ? 'Picking players' : 'Tap to change players'}`}
      onPress={onPress}
      style={({ pressed }) => ({ padding: 16, gap: 10, backgroundColor: pressed ? c.surfaceSunk : active ? c.surfaceRaised : 'transparent' })}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: tint }} />
        <Text variant="label" style={{ flex: 1 }}>
          {label}
          {ids.length ? ` · ${ids.length}` : ''}
        </Text>
        <Text variant="figureSm" color={wins ? tint : c.faint}>
          {wins}
        </Text>
        <Icon name={active ? 'chevronDown' : 'edit'} size={16} color={c.muted} />
      </View>
      {ids.length ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {ids.map((id) => {
            const p = byId.get(id);
            if (!p) return null;
            return (
              <View key={id} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Avatar name={p.name} size={26} />
                <Text variant="bodyMedium" style={{ fontSize: 14 }}>
                  {firstName(p.name)}
                </Text>
              </View>
            );
          })}
        </View>
      ) : (
        <Text variant="caption">{active ? 'Tap players below to add them' : 'Tap to add players'}</Text>
      )}
    </Pressable>
  );
}

/** Who played this set for one team. Fixed (no choice) when the team has exactly enough players. */
function SetPicks({ team, members, picked, size, byId, tint, onToggle }: { team: Team; members: string[]; picked: string[]; size: number; byId: Map<string, Player>; tint: string; onToggle: (id: string) => void }) {
  const { c } = useTheme();
  if (members.length === size) {
    return (
      <Text variant="caption" color={c.inkSoft}>
        {members.map((id) => firstName(byId.get(id)?.name ?? '?')).join(' & ')}
      </Text>
    );
  }
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }} accessibilityLabel={`Team ${team} players for this set`}>
      {members.map((id) => {
        const p = byId.get(id);
        if (!p) return null;
        const on = picked.includes(id);
        return (
          <Pressable
            key={id}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: on }}
            accessibilityLabel={p.name}
            onPress={() => onToggle(id)}
            style={({ pressed }) => ({
              minHeight: 36,
              paddingHorizontal: 12,
              borderRadius: radius.pill,
              justifyContent: 'center',
              borderWidth: 1,
              borderColor: on ? tint : c.lineStrong,
              backgroundColor: on ? tint : pressed ? c.surfaceSunk : 'transparent',
            })}
          >
            <Text variant="bodyMedium" style={{ fontSize: 13 }} color={on ? (tint === c.ink ? c.bg : c.onAccent) : c.inkSoft}>
              {firstName(p.name)}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

function ScoreInput({ value, onChange, won, tint, label }: { value: string; onChange: (v: string) => void; won: boolean; tint: string; label: string }) {
  const { c } = useTheme();
  return (
    <View style={{ flex: 1, minWidth: 0 }}>
      <TextInput
        value={value}
        onChangeText={(t) => onChange(t.replace(/\D/g, '').slice(0, 2))}
        keyboardType="number-pad"
        maxLength={2}
        placeholder="0"
        placeholderTextColor={c.faint}
        accessibilityLabel={label}
        style={{
          width: '100%',
          minHeight: 56,
          textAlign: 'center',
          borderRadius: radius.md,
          borderWidth: won ? 2 : 1,
          borderColor: won ? tint : c.lineStrong,
          backgroundColor: c.surface,
          color: won ? tint : c.ink,
          fontFamily: fonts.displayBold,
          fontSize: 26,
          fontVariant: ['tabular-nums'],
        }}
      />
    </View>
  );
}
