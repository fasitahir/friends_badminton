import type {
  AllTimeStat,
  EnrichedPlayer,
  MatchWithGames,
  Player,
} from "@/lib/supabase/types";

export const AVATAR_TOKENS = [
  "var(--color-avatar-a)",
  "var(--color-avatar-b)",
  "var(--color-avatar-c)",
  "var(--color-avatar-d)",
  "var(--color-avatar-e)",
  "var(--color-avatar-f)",
  "var(--color-avatar-g)",
  "var(--color-avatar-h)",
] as const;

export function getAvatarColor(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return AVATAR_TOKENS[Math.abs(hash) % AVATAR_TOKENS.length];
}

export type EnrichedPlayerWithRecord = EnrichedPlayer & {
  setsWon: number;
  setsLost: number;
  winRate: number;
  peakElo: number;
  recentForm: ("W" | "L")[];
};

export type RecentHighlightSet = {
  id: string;
  sessionId: string;
  sessionDate: string;
  side1Name: string;
  side2Name: string;
  side1Score: number;
  side2Score: number;
  winner: 1 | 2;
  eloDelta: number;
  bwfTag: "Golden Pt" | "Deuce" | null;
};

export type SessionActivity = {
  matches: number;
  sets: number;
};

/**
 * Single-pass O(G) computation of per-player streaks, win/loss counts, 5-set form,
 * peak Elo, and 10-point Elo sparkline from matches ordered newest-first.
 */
export function enrichPlayersWithStats(
  players: Player[],
  matches: MatchWithGames[]
): EnrichedPlayerWithRecord[] {
  type Accumulator = {
    wStreak: number;
    lStreak: number;
    streakActive: boolean;
    totalSets: number;
    setsWon: number;
    setsLost: number;
    sparkline: number[];
    recentForm: ("W" | "L")[];
    runningElo: number;
    peakElo: number;
  };

  const accMap = new Map<string, Accumulator>();
  for (const p of players) {
    const startElo = p.elo_rating ?? 600;
    accMap.set(p.id, {
      wStreak: 0,
      lStreak: 0,
      streakActive: true,
      totalSets: 0,
      setsWon: 0,
      setsLost: 0,
      sparkline: [startElo],
      recentForm: [],
      runningElo: startElo,
      peakElo: startElo,
    });
  }

  for (const m of matches) {
    const games = [...(m.games || [])].sort((a, b) => b.game_number - a.game_number);
    for (const g of games) {
      if (!g.winning_pair_id) continue;

      const p1Ids = [g.pair1?.player1_id, g.pair1?.player2_id].filter(
        (id): id is string => Boolean(id)
      );
      const p2Ids = [g.pair2?.player1_id, g.pair2?.player2_id].filter(
        (id): id is string => Boolean(id)
      );
      const pair1Won = g.winning_pair_id === g.pair1_id;

      const recordSide = (ids: string[], wonSet: boolean, eloChange: number | null) => {
        for (const pid of ids) {
          const acc = accMap.get(pid);
          if (!acc) continue;

          acc.totalSets++;
          if (wonSet) acc.setsWon++;
          else acc.setsLost++;

          if (acc.recentForm.length < 5) {
            acc.recentForm.unshift(wonSet ? "W" : "L");
          }

          if (acc.streakActive) {
            if (wonSet) {
              if (acc.lStreak > 0) acc.streakActive = false;
              else acc.wStreak++;
            } else {
              if (acc.wStreak > 0) acc.streakActive = false;
              else acc.lStreak++;
            }
          }

          if (acc.runningElo > acc.peakElo) acc.peakElo = acc.runningElo;
          const delta = eloChange != null ? eloChange : wonSet ? 15 : -15;
          acc.runningElo -= delta;
          if (acc.runningElo > acc.peakElo) acc.peakElo = acc.runningElo;
          if (acc.sparkline.length < 10) {
            acc.sparkline.unshift(acc.runningElo);
          }
        }
      };

      recordSide(p1Ids, pair1Won, g.pair1_elo_change);
      recordSide(p2Ids, !pair1Won, g.pair2_elo_change);
    }
  }

  return players.map((player) => {
    const acc = accMap.get(player.id)!;
    return {
      ...player,
      winStreak: acc.wStreak,
      lossStreak: acc.lStreak,
      totalSets: acc.totalSets,
      setsWon: acc.setsWon,
      setsLost: acc.setsLost,
      winRate: acc.totalSets > 0 ? (acc.setsWon / acc.totalSets) * 100 : 0,
      sparkline: acc.sparkline,
      recentForm: acc.recentForm,
      peakElo: acc.peakElo,
    };
  });
}

export function buildAllTimeStats(enrichedPlayers: EnrichedPlayerWithRecord[]): AllTimeStat[] {
  return enrichedPlayers
    .filter((p) => !p.is_temporary)
    .map((player): AllTimeStat => ({
      id: player.id,
      name: player.name,
      played: player.totalSets,
      won: player.setsWon,
      winRate: player.winRate,
      winStreak: player.winStreak,
      lossStreak: player.lossStreak,
      totalSets: player.totalSets,
      elo: player.elo_rating,
      has_left: player.has_left,
      left_at: player.left_at,
      recentForm: player.recentForm,
    }))
    .sort((a, b) => b.winRate - a.winRate || b.won - a.won);
}

/**
 * Extracts the latest completed sets across newest-first matches for the dashboard score feed.
 */
export function extractRecentHighlightSets(
  matches: MatchWithGames[],
  limit = 5
): RecentHighlightSet[] {
  const results: RecentHighlightSet[] = [];

  for (const m of matches) {
    const games = [...(m.games || [])].sort((a, b) => b.game_number - a.game_number);
    for (const g of games) {
      if (!g.winning_pair_id || !g.pair1?.player1 || !g.pair2?.player1) continue;

      const side1Name = g.pair1.player2
        ? `${g.pair1.player1.name} & ${g.pair1.player2.name}`
        : g.pair1.player1.name;
      const side2Name = g.pair2.player2
        ? `${g.pair2.player1.name} & ${g.pair2.player2.name}`
        : g.pair2.player1.name;
      const winner: 1 | 2 = g.winning_pair_id === g.pair1_id ? 1 : 2;
      const rawDelta = winner === 1 ? g.pair1_elo_change : g.pair2_elo_change;
      const maxScore = Math.max(g.pair1_score, g.pair2_score);
      const bwfTag = maxScore >= 30 ? "Golden Pt" : maxScore > 21 ? "Deuce" : null;

      results.push({
        id: g.id,
        sessionId: m.session_id,
        sessionDate: m.session?.date ?? m.created_at,
        side1Name,
        side2Name,
        side1Score: g.pair1_score,
        side2Score: g.pair2_score,
        winner,
        eloDelta: rawDelta != null ? Math.abs(Math.round(rawDelta)) : 0,
        bwfTag,
      });

      if (results.length >= limit) return results;
    }
  }

  return results;
}

/**
 * Aggregates match count and completed set count per session_id in a single pass.
 */
export function computeSessionActivityMap(
  matches: MatchWithGames[]
): Record<string, SessionActivity> {
  const map: Record<string, SessionActivity> = {};
  for (const m of matches) {
    const current = map[m.session_id] ?? { matches: 0, sets: 0 };
    current.matches += 1;
    current.sets += (m.games || []).filter((g) => Boolean(g.winning_pair_id)).length;
    map[m.session_id] = current;
  }
  return map;
}
