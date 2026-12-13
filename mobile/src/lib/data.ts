import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useMemo } from 'react';
import { supabase } from './supabase';
import type { MatchWithDetails, Player, Session } from './core/types';
import { derivePlayers, type PlayerSummary } from './derive';

export type LeagueMatch = MatchWithDetails & {
  session: Pick<Session, 'date' | 'name'> | null;
};

export type League = {
  players: Player[];
  sessions: Session[];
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

async function fetchLeague(): Promise<League> {
  const [players, sessions, matches] = await Promise.all([
    supabase.from('players').select('*').order('name'),
    supabase.from('sessions').select('*').order('date', { ascending: false }),
    supabase.from('matches').select(MATCH_SELECT).order('created_at', { ascending: false }),
  ]);
  const error = players.error ?? sessions.error ?? matches.error;
  if (error) throw new Error(error.message);

  const sortedMatches = ((matches.data ?? []) as LeagueMatch[]).map((m) => ({
    ...m,
    games: [...(m.games ?? [])].sort((a, b) => a.game_number - b.game_number),
  }));

  return {
    players: (players.data ?? []) as Player[],
    sessions: (sessions.data ?? []) as Session[],
    matches: sortedMatches,
  };
}

/**
 * The whole league in one request. The group is small (hundreds of sets), so
 * every screen derives what it needs from the same cached copy and
 * navigating between screens never waits on the network.
 */
export function useLeague() {
  const query = useQuery({ queryKey: ['league'], queryFn: fetchLeague });
  const client = useQueryClient();
  const refresh = useCallback(() => client.invalidateQueries({ queryKey: ['league'] }), [client]);

  const summaries = useMemo<Map<string, PlayerSummary>>(
    () => (query.data ? derivePlayers(query.data.players, query.data.matches) : new Map()),
    [query.data],
  );

  return { ...query, league: query.data, summaries, refresh };
}
