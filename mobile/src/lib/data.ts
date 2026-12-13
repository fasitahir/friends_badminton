import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useMemo } from 'react';
import { supabase } from './supabase';
import type { MatchGameWithPairs, MatchWithDetails, PairWithPlayers, Player, Session } from './core/types';
import { derivePlayers, type PlayerSummary } from './derive';
import { outbox, useOutbox, type EditItem, type MatchItem, type MatchPayload, type OutboxItem } from './outbox';
import { getPref, setPref } from './storage';

export type LeagueMatch = MatchWithDetails & {
  session: Pick<Session, 'date' | 'name'> | null;
  match_type?: 'doubles' | 'singles' | null;
  is_ranked?: boolean | null;
  /** A change made on this phone that the server has not confirmed yet. */
  pending?: MatchItem | EditItem;
};

export type LeagueSession = Session & { pending?: boolean };

export type League = {
  players: Player[];
  sessions: LeagueSession[];
  matches: LeagueMatch[];
  /** When this download started; uploads finished before it are included in it. */
  startedAt: number;
};

const PAIR = `*, player1:players!pairs_player1_id_fkey(*), player2:players!pairs_player2_id_fkey(*)`;

const MATCH_SELECT = `*,
  session:sessions(date, name),
  team1:teams!matches_team1_id_fkey(*),
  team2:teams!matches_team2_id_fkey(*),
  winning_team:teams!matches_winning_team_id_fkey(*),
  games:match_games(*,
    pair1:pairs!match_games_pair1_id_fkey(${PAIR}),
    pair2:pairs!match_games_pair2_id_fkey(${PAIR}),
    winning_pair:pairs!match_games_winning_pair_id_fkey(${PAIR}))`;

const CACHE_KEY = 'league-cache-v1';

/** Last download, kept on the phone so the app opens with data even without signal. */
function readCache(): { at: number; data: League } | undefined {
  try {
    const raw = getPref(CACHE_KEY);
    return raw ? JSON.parse(raw) : undefined;
  } catch {
    return undefined;
  }
}

async function fetchLeague(): Promise<League> {
  const startedAt = Date.now();
  const [players, sessions, matches] = await Promise.all([
    supabase.from('players').select('*').order('name'),
    supabase.from('sessions').select('*').order('date', { ascending: false }),
    supabase.from('matches').select(MATCH_SELECT).order('created_at', { ascending: false }),
  ]);
  const error = players.error ?? sessions.error ?? matches.error;
  if (error) throw new Error(error.message);

  const league: League = {
    players: (players.data ?? []) as Player[],
    sessions: (sessions.data ?? []) as Session[],
    matches: ((matches.data ?? []) as LeagueMatch[]).map((m) => ({
      ...m,
      games: [...(m.games ?? [])].sort((a, b) => a.game_number - b.game_number),
    })),
    startedAt,
  };
  setPref(CACHE_KEY, JSON.stringify({ at: Date.now(), data: league }));
  return league;
}

/** Sets from a saved payload, in the same shape the server returns. */
function gamesFrom(payload: MatchPayload, matchId: string, sessionId: string, at: string, byId: Map<string, Player>): MatchGameWithPairs[] {
  const pair = (id: string, ids: string[]): PairWithPlayers =>
    ({
      id,
      session_id: sessionId,
      created_at: at,
      player1_id: ids[0],
      player2_id: ids[1] ?? null,
      player1: byId.get(ids[0]) as Player,
      player2: (ids[1] ? byId.get(ids[1]) : null) as Player,
    }) as PairWithPlayers;
  return payload.sets.map((s, i) => {
    const p1 = pair(`${matchId}:${i}:a`, s.side1);
    const p2 = pair(`${matchId}:${i}:b`, s.side2);
    const winner = s.score1 > s.score2 ? p1 : p2;
    return {
      id: `${matchId}:${i}`,
      match_id: matchId,
      game_number: i + 1,
      pair1_id: p1.id,
      pair2_id: p2.id,
      pair1_score: s.score1,
      pair2_score: s.score2,
      winning_pair_id: winner.id,
      pair1_p1_elo_before: null,
      pair1_p2_elo_before: null,
      pair2_p1_elo_before: null,
      pair2_p2_elo_before: null,
      pair1_elo_change: null,
      pair2_elo_change: null,
      pair1: p1,
      pair2: p2,
      winning_pair: winner,
    };
  });
}

/**
 * Lay changes made on this phone over the downloaded data, so a match saved
 * offline (or a set added) looks and counts exactly like everything else.
 * Elo moves once the server has it.
 */
function withPending(base: League, items: OutboxItem[], sessionMap: Record<string, string>): League {
  if (!items.length) return base;
  const byId = new Map(base.players.map((p) => [p.id, p]));
  const baseSessionIds = new Set(base.sessions.map((s) => s.id));
  const baseMatchIds = new Set(base.matches.map((m) => m.id));

  const extraSessions: LeagueSession[] = [];
  for (const i of items) {
    if (i.kind !== 'session') continue;
    const id = i.status === 'uploaded' ? i.serverId! : i.ref;
    if (baseSessionIds.has(id)) continue;
    extraSessions.push({ id, name: i.payload.name, date: i.payload.date, notes: i.payload.notes, created_at: i.createdAt, pending: i.status !== 'uploaded' });
  }
  const sessions = [...extraSessions, ...base.sessions].sort((a, b) => b.date.localeCompare(a.date));
  const sessionInfo = new Map(sessions.map((s) => [s.id, s]));

  const extraMatches: LeagueMatch[] = [];
  for (const item of items) {
    if (item.kind !== 'match') continue;
    const id = item.status === 'uploaded' ? item.serverId! : item.ref;
    if (baseMatchIds.has(id)) continue;
    const sessionId = sessionMap[item.payload.session_id] ?? item.payload.session_id;
    const info = sessionInfo.get(sessionId);
    extraMatches.push({
      id,
      session_id: sessionId,
      team1_id: null,
      team2_id: null,
      best_of: item.payload.best_of,
      winning_team_id: null,
      created_at: item.createdAt,
      match_type: item.payload.match_type,
      is_ranked: item.payload.is_ranked,
      team1: null,
      team2: null,
      winning_team: null,
      games: gamesFrom(item.payload, id, sessionId, item.createdAt, byId),
      session: info ? { date: info.date, name: info.name } : null,
      pending: item.status === 'uploaded' ? undefined : item,
    });
  }

  let matches = [...extraMatches, ...base.matches];

  // Edits replace the sets of the match they belong to.
  const edits = items.filter((i): i is EditItem => i.kind === 'edit');
  if (edits.length) {
    const latest = new Map(edits.map((e) => [e.matchId, e]));
    matches = matches.map((m) => {
      const e = latest.get(m.id);
      if (!e) return m;
      return {
        ...m,
        best_of: e.payload.best_of,
        match_type: e.payload.match_type,
        is_ranked: e.payload.is_ranked,
        games: gamesFrom(e.payload, m.id, m.session_id, m.created_at, byId),
        pending: e.status === 'uploaded' ? m.pending : e,
      };
    });
  }

  matches.sort((a, b) => b.created_at.localeCompare(a.created_at));
  return { ...base, sessions, matches };
}

/**
 * The whole league in one request. The group is small (hundreds of sets), so
 * every screen derives what it needs from the same cached copy and
 * navigating between screens never waits on the network.
 */
export function useLeague() {
  const query = useQuery({
    queryKey: ['league'],
    queryFn: fetchLeague,
    initialData: () => readCache()?.data,
    initialDataUpdatedAt: () => readCache()?.at,
  });
  const client = useQueryClient();
  const refresh = useCallback(() => client.invalidateQueries({ queryKey: ['league'] }), [client]);
  const { items, sessionMap } = useOutbox();

  // Fresh data has arrived: uploads it already contains no longer need the local copy.
  const startedAt = query.data?.startedAt;
  useEffect(() => {
    if (startedAt) outbox.prune(startedAt);
  }, [startedAt]);

  const league = useMemo(() => (query.data ? withPending(query.data, items, sessionMap) : undefined), [query.data, items, sessionMap]);
  const summaries = useMemo<Map<string, PlayerSummary>>(
    () => (league ? derivePlayers(league.players, league.matches) : new Map()),
    [league],
  );

  // The all-time Elo leader among active regulars: the one who wears the laurel.
  const topperId = useMemo(
    () =>
      league?.players
        .filter((p) => !p.is_temporary && !p.has_left)
        .reduce<Player | null>((best, p) => (!best || p.elo_rating > best.elo_rating ? p : best), null)?.id ?? null,
    [league],
  );

  return {
    ...query,
    league,
    summaries,
    topperId,
    refresh,
    // With saved data on screen, a failed refresh is not an error worth showing.
    error: query.data ? null : query.error,
    isLoading: query.isLoading && !query.data,
  };
}
