import type { MatchGameWithPairs, PairWithPlayers, Player } from './core/types';
import type { LeagueMatch } from './data';

export type SetResult = 'W' | 'L';

export type PlayerSet = {
  id: string;
  matchId: string;
  sessionId: string;
  sessionName: string | null;
  date: string | null;
  won: boolean;
  myScore: number;
  theirScore: number;
  partner: Player | null;
  opponents: Player[];
  eloChange: number | null;
};

export type PlayerSummary = {
  player: Player;
  played: number;
  won: number;
  lost: number;
  winRate: number;
  /** Newest first, at most 5. */
  form: SetResult[];
  winStreak: number;
  lossStreak: number;
  /** Elo after each set, oldest to newest, ending at the current rating. */
  eloHistory: number[];
  peakElo: number;
  /** Elo gained or lost over the last 10 sets. */
  recentDelta: number;
  sets: PlayerSet[];
};

const inPair = (id: string, pair: PairWithPlayers | null | undefined) =>
  !!pair && (pair.player1_id === id || pair.player2_id === id);

const members = (pair: PairWithPlayers) =>
  [pair.player1, pair.player2].filter(Boolean) as Player[];

/** All decided sets, newest first. */
export function decidedSets(matches: LeagueMatch[]) {
  const out: { set: MatchGameWithPairs; match: LeagueMatch }[] = [];
  for (const match of matches) {
    for (let i = match.games.length - 1; i >= 0; i--) {
      const set = match.games[i];
      if (set.winning_pair_id && set.pair1 && set.pair2) out.push({ set, match });
    }
  }
  return out;
}

export function derivePlayers(players: Player[], matches: LeagueMatch[]) {
  const all = decidedSets(matches);
  const result = new Map<string, PlayerSummary>();

  for (const player of players) {
    const sets: PlayerSet[] = [];
    for (const { set, match } of all) {
      const mine1 = inPair(player.id, set.pair1);
      const mine2 = inPair(player.id, set.pair2);
      if (!mine1 && !mine2) continue;
      const mine = mine1 ? set.pair1 : set.pair2;
      const theirs = mine1 ? set.pair2 : set.pair1;
      sets.push({
        id: set.id,
        matchId: match.id,
        sessionId: match.session_id,
        sessionName: match.session?.name ?? null,
        date: match.session?.date ?? match.created_at,
        won: set.winning_pair_id === mine.id,
        myScore: mine1 ? set.pair1_score : set.pair2_score,
        theirScore: mine1 ? set.pair2_score : set.pair1_score,
        partner: members(mine).find((p) => p.id !== player.id) ?? null,
        opponents: members(theirs),
        eloChange: mine1 ? set.pair1_elo_change : set.pair2_elo_change,
      });
    }

    let winStreak = 0;
    let lossStreak = 0;
    for (const s of sets) {
      if (s.won && lossStreak === 0) winStreak++;
      else if (!s.won && winStreak === 0) lossStreak++;
      else break;
    }

    // Walk back from the current rating to rebuild the Elo line.
    const history = [player.elo_rating];
    let elo = player.elo_rating;
    for (const s of sets.slice(0, 40)) {
      elo -= s.eloChange ?? (s.won ? 15 : -15);
      history.unshift(elo);
    }
    const peak = Math.max(...history);
    const back10 = history[Math.max(0, history.length - 11)];

    const won = sets.filter((s) => s.won).length;
    result.set(player.id, {
      player,
      played: sets.length,
      won,
      lost: sets.length - won,
      winRate: sets.length ? (won / sets.length) * 100 : 0,
      form: sets.slice(0, 5).map((s) => (s.won ? 'W' : 'L')),
      winStreak,
      lossStreak,
      eloHistory: history,
      peakElo: Math.round(peak),
      recentDelta: Math.round(player.elo_rating - back10),
      sets,
    });
  }
  return result;
}

/** Distinct "YYYY-MM" months that have at least one match, newest first. */
export function monthsWithPlay(matches: LeagueMatch[]) {
  const seen = new Set<string>();
  for (const m of matches) {
    const src = m.session?.date ?? m.created_at;
    if (src) seen.add(String(src).slice(0, 7));
  }
  return [...seen].sort().reverse();
}
