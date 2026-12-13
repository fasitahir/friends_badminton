/**
 * Live monthly leaderboard, computed from matches in memory.
 *
 * Mirrors the rules of the snapshot_previous_month() database function so the
 * live month and saved months agree:
 *   - a match belongs to the month of its session date (not when it was typed in);
 *   - only sets with a recorded winner count;
 *   - a set involving a temporary player counts as half a set.
 */

type MonthlyPlayerRef = { is_temporary?: boolean | null } | null | undefined;

type MonthlyPair = {
  player1_id?: string | null;
  player2_id?: string | null;
  player1?: MonthlyPlayerRef;
  player2?: MonthlyPlayerRef;
} | null | undefined;

export type MonthlyGame = {
  pair1_id: string;
  pair2_id: string;
  winning_pair_id: string | null;
  pair1?: MonthlyPair;
  pair2?: MonthlyPair;
};

export type MonthlyMatch = {
  created_at?: string | null;
  session?: { date?: string | null } | null;
  games?: MonthlyGame[] | null;
};

export type MonthlyPlayer = {
  id: string;
  name: string;
  nickname?: string | null;
  elo_rating: number;
  is_temporary?: boolean | null;
  has_left?: boolean | null;
  left_at?: string | null;
};

export type MonthlyEntry = {
  player_id: string;
  sets_played: number;
  sets_won: number;
  sets_lost: number;
  win_rate: number;
  player: {
    id: string;
    name: string;
    nickname: string | null;
    elo_rating: number;
    has_left: boolean | null | undefined;
    left_at: string | null | undefined;
  };
};

/** "YYYY-MM" for a match: its session date, falling back to when it was recorded. */
export function matchMonth(match: MonthlyMatch): string | null {
  const source = match.session?.date ?? match.created_at;
  return source ? String(source).slice(0, 7) : null;
}

/** Current month as "YYYY-MM". */
export function currentMonthKey(now = new Date()): string {
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

function involvesTemporaryPlayer(g: MonthlyGame): boolean {
  return Boolean(
    g.pair1?.player1?.is_temporary ||
      g.pair1?.player2?.is_temporary ||
      g.pair2?.player1?.is_temporary ||
      g.pair2?.player2?.is_temporary
  );
}

export function computeMonthlyEntries(
  players: MonthlyPlayer[],
  matches: MonthlyMatch[],
  month: string
): MonthlyEntry[] {
  const monthGames = matches
    .filter((m) => matchMonth(m) === month)
    .flatMap((m) => m.games ?? [])
    .filter((g) => g.winning_pair_id != null);

  return players
    .filter((player) => !player.is_temporary)
    .filter((player) => {
      if (!player.has_left) return true;
      const leftMonth = player.left_at ? String(player.left_at).slice(0, 7) : month;
      return month < leftMonth;
    })
    .map((player) => {
      let played = 0;
      let won = 0;
      for (const g of monthGames) {
        const inP1 = g.pair1?.player1_id === player.id || g.pair1?.player2_id === player.id;
        const inP2 = g.pair2?.player1_id === player.id || g.pair2?.player2_id === player.id;
        if (!inP1 && !inP2) continue;
        const weight = involvesTemporaryPlayer(g) ? 0.5 : 1;
        played += weight;
        if (g.winning_pair_id === (inP1 ? g.pair1_id : g.pair2_id)) won += weight;
      }
      return {
        player_id: player.id,
        sets_played: played,
        sets_won: won,
        sets_lost: played - won,
        win_rate: played > 0 ? (won / played) * 100 : 0,
        player: {
          id: player.id,
          name: player.name,
          nickname: player.nickname || null,
          elo_rating: player.elo_rating,
          has_left: player.has_left,
          left_at: player.left_at,
        },
      };
    })
    .filter((entry) => entry.sets_played > 0)
    .sort((a, b) => b.win_rate - a.win_rate || b.sets_won - a.sets_won);
}
