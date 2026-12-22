import { describe, expect, it } from "vitest";
import { generateSessionSchedule } from "@/lib/scheduler";
import type { Player } from "@/lib/supabase/types";

function makePlayers(count: number): Player[] {
  return Array.from({ length: count }, (_, i) => ({
    id: `p-${i + 1}`,
    name: `Player ${i + 1}`,
    nickname: null,
    elo_rating: 600 + i * 40,
    is_temporary: false,
    has_left: false,
    left_at: null,
    created_at: "2026-01-01T00:00:00Z",
  }));
}

describe("session scheduler", () => {
  it("throws when fewer than 4 players are provided", () => {
    expect(() => generateSessionSchedule(makePlayers(3))).toThrow();
  });

  it.each([4, 5, 6, 8])("generates valid conflict-free schedules for %i players", (count) => {
    const players = makePlayers(count);
    const summary = generateSessionSchedule(players);

    expect(summary.matches.length).toBeGreaterThan(0);
    expect(summary.pairs.length).toBeGreaterThanOrEqual(2);

    for (const match of summary.matches) {
      const ids = [
        match.pair1.player1.id,
        match.pair1.player2.id,
        match.pair2.player1.id,
        match.pair2.player2.id,
      ];
      // Every match must have 4 distinct players
      expect(new Set(ids).size).toBe(4);
      if (match.sittingOut) {
        expect(ids).not.toContain(match.sittingOut.id);
      }
    }

    // Every paired player plays at least 1 match; for even counts every player plays
    const pairedIds = new Set(
      summary.pairs.flatMap((pair) => [pair.player1.id, pair.player2.id])
    );
    for (const entry of summary.playerMatchCounts) {
      if (count % 2 === 0 || pairedIds.has(entry.player.id)) {
        expect(entry.count).toBeGreaterThan(0);
      }
    }
  });
});
