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
};

/**
 * Single-pass O(G) computation of per-player streaks, win/loss counts, peak Elo,
 * and 10-point Elo sparkline from matches ordered newest-first.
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
    }))
    .sort((a, b) => b.winRate - a.winRate || b.won - a.won);
}
