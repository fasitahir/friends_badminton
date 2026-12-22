export type EloTierKey =
  | "legend"
  | "grandmaster"
  | "master"
  | "expert"
  | "club"
  | "beginner"
  | "rookie"
  | "backyard";

export type EloTier = {
  key: EloTierKey;
  label: string;
  token: string;
  minElo: number;
};

export function getEloTier(elo: number | null | undefined): EloTier {
  const currentElo = elo ?? 600;

  if (currentElo >= 1500) {
    return { key: "legend", label: "Legend", token: "var(--tier-legend)", minElo: 1500 };
  }
  if (currentElo >= 1300) {
    return { key: "grandmaster", label: "Grandmaster", token: "var(--tier-grandmaster)", minElo: 1300 };
  }
  if (currentElo >= 1050) {
    return { key: "master", label: "Master", token: "var(--tier-master)", minElo: 1050 };
  }
  if (currentElo >= 850) {
    return { key: "expert", label: "Expert", token: "var(--tier-expert)", minElo: 850 };
  }
  if (currentElo >= 700) {
    return { key: "club", label: "Club Player", token: "var(--tier-club)", minElo: 700 };
  }
  if (currentElo >= 600) {
    return { key: "beginner", label: "Beginner", token: "var(--tier-beginner)", minElo: 600 };
  }
  if (currentElo >= 500) {
    return { key: "rookie", label: "Rookie", token: "var(--tier-rookie)", minElo: 500 };
  }

  return { key: "backyard", label: "Backyard Player", token: "var(--tier-backyard)", minElo: 0 };
}

export function getNextTierProgress(elo: number | null | undefined) {
  const currentElo = elo ?? 600;

  if (currentElo >= 1500) return null; // Max tier
  if (currentElo >= 1300) return { nextLabel: "Legend", nextElo: 1500, prevElo: 1300, current: currentElo };
  if (currentElo >= 1050) return { nextLabel: "Grandmaster", nextElo: 1300, prevElo: 1050, current: currentElo };
  if (currentElo >= 850) return { nextLabel: "Master", nextElo: 1050, prevElo: 850, current: currentElo };
  if (currentElo >= 700) return { nextLabel: "Expert", nextElo: 850, prevElo: 700, current: currentElo };
  if (currentElo >= 600) return { nextLabel: "Club Player", nextElo: 700, prevElo: 600, current: currentElo };
  if (currentElo >= 500) return { nextLabel: "Beginner", nextElo: 600, prevElo: 500, current: currentElo };

  return { nextLabel: "Rookie", nextElo: 500, prevElo: 400, current: currentElo };
}
