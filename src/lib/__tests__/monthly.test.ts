import { describe, expect, it } from "vitest";
import { computeMonthlyEntries, matchMonth, type MonthlyMatch } from "@/lib/monthly";

describe("monthly leaderboard calculations", () => {
  const players = [
    { id: "p1", name: "Ali", nickname: null, elo_rating: 700, is_temporary: false, has_left: false, left_at: null },
    { id: "p2", name: "Bilal", nickname: null, elo_rating: 680, is_temporary: false, has_left: true, left_at: "2026-08-01" },
    { id: "p3", name: "Guest", nickname: null, elo_rating: 600, is_temporary: true, has_left: false, left_at: null },
    { id: "p4", name: "Zain", nickname: null, elo_rating: 650, is_temporary: false, has_left: false, left_at: null },
  ];

  const matches: MonthlyMatch[] = [
    {
      created_at: "2026-09-02T10:00:00Z",
      session: { date: "2026-08-30" }, // Session date takes precedence over created_at
      games: [
        {
          pair1_id: "pair1",
          pair2_id: "pair2",
          winning_pair_id: "pair1",
          pair1: {
            player1_id: "p1",
            player2_id: "p2",
            player1: { is_temporary: false },
            player2: { is_temporary: false },
          },
          pair2: {
            player1_id: "p3",
            player2_id: "p4",
            player1: { is_temporary: true }, // Temp player -> 0.5 weight
            player2: { is_temporary: false },
          },
        },
      ],
    },
  ];

  it("buckets matches by session date instead of created_at", () => {
    expect(matchMonth(matches[0])).toBe("2026-08");
  });

  it("applies 0.5 weight for sets with temporary players and excludes departed players", () => {
    const augEntries = computeMonthlyEntries(players, matches, "2026-08");
    // Bilal left in 2026-08 so is excluded from 2026-08 leaderboard
    expect(augEntries.some((e) => e.player_id === "p2")).toBe(false);
    // Ali won 1 temp-weighted set => 0.5 played, 0.5 won, 100% win rate
    const ali = augEntries.find((e) => e.player_id === "p1")!;
    expect(ali.sets_played).toBe(0.5);
    expect(ali.sets_won).toBe(0.5);
    expect(ali.win_rate).toBe(100);
  });
});
