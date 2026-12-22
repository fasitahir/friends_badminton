import { describe, expect, it } from "vitest";
import { getEloTier, getNextTierProgress } from "@/lib/elo";

describe("elo tiers", () => {
  it("maps Elo thresholds to semantic tiers", () => {
    expect(getEloTier(1550).key).toBe("legend");
    expect(getEloTier(1300).key).toBe("grandmaster");
    expect(getEloTier(1050).key).toBe("master");
    expect(getEloTier(850).key).toBe("expert");
    expect(getEloTier(700).key).toBe("club");
    expect(getEloTier(600).key).toBe("beginner");
    expect(getEloTier(500).key).toBe("rookie");
    expect(getEloTier(450).key).toBe("backyard");
  });

  it("defaults null/undefined Elo to 600 (Beginner)", () => {
    expect(getEloTier(null).key).toBe("beginner");
    expect(getEloTier(undefined).key).toBe("beginner");
  });

  it("computes next tier progress and returns null at Legend", () => {
    expect(getNextTierProgress(1500)).toBeNull();
    expect(getNextTierProgress(750)).toEqual({
      nextLabel: "Expert",
      nextElo: 850,
      prevElo: 700,
      current: 750,
    });
  });
});
