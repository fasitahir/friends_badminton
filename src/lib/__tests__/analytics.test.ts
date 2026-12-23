import { describe, expect, it } from "vitest";
import {
  computeAllPairStats,
  computeAllPlayerStats,
  computeBestPartners,
  computeHeadToHead,
  computeRecords,
  computeToughestOpponents,
} from "@/lib/analytics";
import type { MatchWithDetails, PairWithPlayers, Player } from "@/lib/supabase/types";

function makePlayer(id: string, name: string, is_temporary = false): Player {
  return {
    id,
    name,
    nickname: null,
    elo_rating: 650,
    is_temporary,
    has_left: false,
    left_at: null,
    created_at: "2026-01-01T00:00:00Z",
  };
}

function makePair(id: string, p1: Player, p2: Player | null): PairWithPlayers {
  return {
    id,
    player1_id: p1.id,
    player2_id: p2?.id ?? null,
    session_id: "s1",
    created_at: "2026-01-01T00:00:00Z",
    player1: p1,
    player2: p2,
  };
}

describe("analytics calculations", () => {
  const ali = makePlayer("p1", "Ali");
  const bilal = makePlayer("p2", "Bilal");
  const zain = makePlayer("p3", "Zain");
  const omar = makePlayer("p4", "Omar");
  const players = [ali, bilal, zain, omar];

  const pairAB = makePair("pair-ab", ali, bilal);
  const pairZO = makePair("pair-zo", zain, omar);
  const singlesA = makePair("single-a", ali, null);
  const singlesZ = makePair("single-z", zain, null);

  const matches: MatchWithDetails[] = [
    {
      id: "m1",
      session_id: "s1",
      team1_id: null,
      team2_id: null,
      best_of: 3,
      winning_team_id: null,
      match_type: "doubles",
      is_ranked: true,
      created_at: "2026-05-01T10:00:00Z",
      team1: null,
      team2: null,
      winning_team: null,
      games: [
        {
          id: "g1",
          match_id: "m1",
          game_number: 1,
          pair1_id: pairAB.id,
          pair2_id: pairZO.id,
          pair1_score: 21,
          pair2_score: 14,
          winning_pair_id: pairAB.id,
          pair1_p1_elo_before: 650,
          pair1_p2_elo_before: 650,
          pair2_p1_elo_before: 650,
          pair2_p2_elo_before: 650,
          pair1_elo_change: 12,
          pair2_elo_change: -12,
          pair1: pairAB,
          pair2: pairZO,
          winning_pair: pairAB,
        },
        // Singles set — should count for players & H2H but be excluded from doubles pair stats
        {
          id: "g2",
          match_id: "m1",
          game_number: 2,
          pair1_id: singlesA.id,
          pair2_id: singlesZ.id,
          pair1_score: 18,
          pair2_score: 21,
          winning_pair_id: singlesZ.id,
          pair1_p1_elo_before: 662,
          pair1_p2_elo_before: null,
          pair2_p1_elo_before: 638,
          pair2_p2_elo_before: null,
          pair1_elo_change: -14,
          pair2_elo_change: 14,
          pair1: singlesA,
          pair2: singlesZ,
          winning_pair: singlesZ,
        },
      ],
    },
  ];

  it("computes player stats including singles and doubles sets", () => {
    const stats = computeAllPlayerStats(players, matches);
    const aliStats = stats.find((s) => s.player.id === ali.id)!;
    expect(aliStats.setsPlayed).toBe(2);
    expect(aliStats.setsWon).toBe(1);
    expect(aliStats.setsLost).toBe(1);
    expect(aliStats.winRate).toBe(50);
  });

  it("excludes singles sets from pair stats and tolerates missing players safely", () => {
    const pairStats = computeAllPairStats(players, matches);
    expect(pairStats).toHaveLength(2);
    expect(pairStats[0].winRate).toBe(100);

    // Missing player from roster should not throw
    expect(() => computeAllPairStats([ali, bilal], matches)).not.toThrow();
  });

  it("computes head-to-head, best partners, and toughest opponents", () => {
    const h2h = computeHeadToHead(ali, zain, matches);
    expect(h2h.timesFaced).toBe(2);
    expect(h2h.playerAWins).toBe(1);
    expect(h2h.playerBWins).toBe(1);

    const partners = computeBestPartners(ali.id, players, matches);
    expect(partners[0]?.partner.id).toBe(bilal.id);
    expect(partners[0]?.winRate).toBe(100);

    const opps = computeToughestOpponents(ali.id, players, matches);
    expect(opps.some((o) => o.opponent.id === zain.id)).toBe(true);
  });

  it("links biggestMarginWin records directly to the matching session set anchor", () => {
    const records = computeRecords(players, matches);
    expect(records.biggestMarginWin).toHaveLength(2);
    expect(records.biggestMarginWin[0]).toMatchObject({
      id: "g1",
      label: "Ali & Bilal",
      value: 7,
      href: "/sessions/s1?set=g1#set-g1",
    });
    expect(records.biggestMarginWin[1]).toMatchObject({
      id: "g2",
      label: "Zain",
      value: 3,
      href: "/sessions/s1?set=g2#set-g2",
    });
  });
});
