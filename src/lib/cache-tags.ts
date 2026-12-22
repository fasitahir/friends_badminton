export const CACHE_TAGS = {
  players: "players",
  sessions: "sessions",
  matches: "matches",
  analytics: "analytics",
  monthlySnapshots: "monthly_snapshots",
} as const;

export type CacheTag = (typeof CACHE_TAGS)[keyof typeof CACHE_TAGS];
