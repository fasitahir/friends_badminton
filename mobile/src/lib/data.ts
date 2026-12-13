import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useMemo } from 'react';
import { supabase } from './supabase';
import type { MatchGameWithPairs, MatchWithDetails, PairWithPlayers, Player, Session } from './core/types';
import { derivePlayers, type PlayerSummary } from './derive';
import { useOutbox, type MatchItem, type OutboxItem } from './outbox';
import { getPref, setPref } from './storage';

export type LeagueMatch = MatchWithDetails & {
  session: Pick<Session, 'date' | 'name'> | null;
  /** Saved on this phone, not uploaded yet. */
  pending?: MatchItem;
};

export type LeagueSession = Session & { pending?: boolean };

export type League = {
  players: Player[];
  sessions: LeagueSession[];
  matches: LeagueMatch[];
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
  };
  setPref(CACHE_KEY, JSON.stringify({ at: Date.now(), data: league }));
  return league;
}

/**
 * Turn waiting items into the same shapes the server returns, so a match saved
 * offline looks and counts exactly like an uploaded one (Elo moves once it uploads).
 */
function withPending(base: League, items: OutboxItem[], sessionMap: Record<string, string>): League {
  if (!items.length) return base;
  const byId = new Map(base.players.map((p) => [p.id, p]));

  const pendingSessions: LeagueSession[] = items
    .filter((i) => i.kind === 'session')
    .map((i) => ({ id: i.ref, name: i.payload.name, date: i.payload.date, notes: i.payload.notes, created_at: i.createdAt, pending: true }));
  const sessions = [...pendingSessions, ...base.sessions].sort((a, b) => b.date.localeCompare(a.date));
  const sessionInfo = new Map(sessions.map((s) => [s.id, s]));

  const pendingMatches: LeagueMatch[] = items
    .filter((i): i is MatchItem => i.kind === 'match')
    .map((item) => {
      const sessionId = sessionMap[item.payload.session_id] ?? item.payload.session_id;
      const pair = (id: string, ids: string[]): PairWithPlayers =>
        ({
          id,
          session_id: sessionId,
          created_at: item.createdAt,
          player1_id: ids[0],
          player2_id: ids[1] ?? null,
          player1: byId.get(ids[0]) as Player,
          player2: (ids[1] ? byId.get(ids[1]) : null) as Player,
        }) as PairWithPlayers;
      const games: MatchGameWithPairs[] = item.payload.sets.map((s, i) => {
        const p1 = pair(`${item.ref}:${i}:a`, s.side1);
        const p2 = pair(`${item.ref}:${i}:b`, s.side2);
        const winner = s.score1 > s.score2 ? p1 : p2;
        return {
          id: `${item.ref}:${i}`,
          match_id: item.ref,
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
      const info = sessionInfo.get(sessionId);
      return {
        id: item.ref,
        session_id: sessionId,
        team1_id: null,
        team2_id: null,
        best_of: item.payload.best_of,
        winning_team_id: null,
        created_at: item.createdAt,
        team1: null,
        team2: null,
        winning_team: null,
        games,
        session: info ? { date: info.date, name: info.name } : null,
        pending: item,
      };
    });

  const matches = [...pendingMatches, ...base.matches].sort((a, b) => b.created_at.localeCompare(a.created_at));
  return { players: base.players, sessions, matches };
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

  const league = useMemo(() => (query.data ? withPending(query.data, items, sessionMap) : undefined), [query.data, items, sessionMap]);
  const summaries = useMemo<Map<string, PlayerSummary>>(
    () => (league ? derivePlayers(league.players, league.matches) : new Map()),
    [league],
  );

  return {
    ...query,
    league,
    summaries,
    refresh,
    // With saved data on screen, a failed refresh is not an error worth showing.
    error: query.data ? null : query.error,
    isLoading: query.isLoading && !query.data,
  };
}
