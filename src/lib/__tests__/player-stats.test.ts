import { describe, expect, it } from "vitest";
import {
  buildAllTimeStats,
  computeSessionActivityMap,
  enrichPlayersWithStats,
  extractRecentHighlightSets,
} from "../player-stats";
import type { MatchWithGames, Player } from "../supabase/types";

function makePlayer(id: string, name: string, elo = 600): Player {
  return {
    id,
    name,
    nickname: null,
    elo_rating: elo,
    is_temporary: false,
    has_left: false,
    left_at: null,
    created_at: "2026-01-01T00:00:00Z",
  };
}

describe("player-stats dashboard helpers", () => {
  const p1 = makePlayer("p1", "Ali", 720);
  const p2 = makePlayer("p2", "Bilal", 680);
  const p3 = makePlayer("p3", "Zain", 610);
  const p4 = makePlayer("p4", "Omar", 590);

  const pairA = {
    id: "pair-a",
    player1_id: p1.id,
    player2_id: p2.id,
    session_id: "s1",
    created_at: "2026-12-20T18:00:00Z",
    player1: p1,
    player2: p2,
  };

  const pairB = {
    id: "pair-b",
    player1_id: p3.id,
    player2_id: p4.id,
    session_id: "s1",
    created_at: "2026-12-20T18:00:00Z",
    player1: p3,
    player2: p4,
  };

  // Matches ordered newest-first as returned by getMatchesWithDetails()
  const matches: MatchWithGames[] = [
    {
      id: "m2",
      session_id: "s2",
      team1_id: null,
      team2_id: null,
      best_of: 3,
      winning_team_id: null,
      match_type: "doubles",
      is_ranked: true,
      created_at: "2026-12-21T19:00:00Z",
      session: { date: "2026-12-21" },
      games: [
        {
          id: "g3",
          match_id: "m2",
          game_number: 1,
          pair1_id: pairA.id,
          pair2_id: pairB.id,
          pair1_score: 21,
          pair2_score: 18,
          winning_pair_id: pairA.id,
          pair1_p1_elo_before: 700,
          pair1_p2_elo_before: 660,
          pair2_p1_elo_before: 620,
          pair2_p2_elo_before: 600,
          pair1_elo_change: 12,
          pair2_elo_change: -12,
          pair1: pairA,
          pair2: pairB,
        },
        {
          id: "g4",
          match_id: "m2",
          game_number: 2,
          pair1_id: pairA.id,
          pair2_id: pairB.id,
          pair1_score: 24,
          pair2_score: 22,
          winning_pair_id: pairA.id,
          pair1_p1_elo_before: 712,
          pair1_p2_elo_before: 672,
          pair2_p1_elo_before: 608,
          pair2_p2_elo_before: 588,
          pair1_elo_change: 8,
          pair2_elo_change: -8,
          pair1: pairA,
          pair2: pairB,
        },
      ],
    },
    {
      id: "m1",
      session_id: "s1",
      team1_id: null,
      team2_id: null,
      best_of: 1,
      winning_team_id: null,
      match_type: "doubles",
      is_ranked: true,
      created_at: "2026-12-18T19:00:00Z",
      session: { date: "2026-12-18" },
      games: [
        {
          id: "g1",
          match_id: "m1",
          game_number: 1,
          pair1_id: pairA.id,
          pair2_id: pairB.id,
          pair1_score: 29,
          pair2_score: 30,
          winning_pair_id: pairB.id,
          pair1_p1_elo_before: 715,
          pair1_p2_elo_before: 675,
          pair2_p1_elo_before: 605,
          pair2_p2_elo_before: 585,
          pair1_elo_change: -15,
          pair2_elo_change: 15,
          pair1: pairA,
          pair2: pairB,
        },
      ],
    },
  ];

  it("computes chronological 5-set recentForm, streaks, and forwards form to allTimeStats", () => {
    const enriched = enrichPlayersWithStats([p1, p2, p3, p4], matches);
    const ali = enriched.find((p) => p.id === "p1")!;
    const zain = enriched.find((p) => p.id === "p3")!;

    // Oldest -> newest: g1 (L), g3 (W), g4 (W)
    expect(ali.recentForm).toEqual(["L", "W", "W"]);
    expect(ali.winStreak).toBe(2);
    expect(ali.lossStreak).toBe(0);
    expect(ali.setsWon).toBe(2);
    expect(ali.setsLost).toBe(1);

    expect(zain.recentForm).toEqual(["W", "L", "L"]);
    expect(zain.lossStreak).toBe(2);

    const allTime = buildAllTimeStats(enriched);
    expect(allTime.find((a) => a.id === "p1")?.recentForm).toEqual(["L", "W", "W"]);
  });

  it("extracts recent highlight sets with BWF deuce and golden point tags", () => {
    const sets = extractRecentHighlightSets(matches, 5);
    expect(sets).toHaveLength(3);
    expect(sets[0]).toMatchObject({
      id: "g4",
      sessionId: "s2",
      side1Name: "Ali & Bilal",
      side2Name: "Zain & Omar",
      side1Score: 24,
      side2Score: 22,
      winner: 1,
      eloDelta: 8,
      bwfTag: "Deuce",
    });
    expect(sets[1]).toMatchObject({
      id: "g3",
      bwfTag: null,
      eloDelta: 12,
    });
    expect(sets[2]).toMatchObject({
      id: "g1",
      winner: 2,
      bwfTag: "Golden Pt",
      eloDelta: 15,
    });
  });

  it("aggregates match and set activity counts per session", () => {
    const activity = computeSessionActivityMap(matches);
    expect(activity).toEqual({
      s2: { matches: 1, sets: 2 },
      s1: { matches: 1, sets: 1 },
    });
  });
});
