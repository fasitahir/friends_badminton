/**
 * Centralized data-fetching layer with caching.
 *
 * IMPORTANT: `unstable_cache` cannot call `cookies()` or any other dynamic
 * data source inside its callback. Because our Supabase `createClient` reads
 * cookies, we use a lightweight direct client with the public anon key for
 * public read-only cached queries.
 *
 * All raw fetchers check Supabase `{ error }` and throw on failure so
 * `unstable_cache` never caches a transient DB/network failure as empty data.
 */

import { cache } from "react";
import { unstable_cache } from "next/cache";
import { createClient as createBrowserClient } from "@supabase/supabase-js";
import { CACHE_TAGS } from "./cache-tags";
import type { MonthlyPlayerEntry, Player, Session } from "@/lib/supabase/types";

export { CACHE_TAGS };

// Default revalidation window (seconds)
const DEFAULT_REVALIDATE = 60;

/** Check if Supabase environment variables are configured. */
export function isSupabaseConfigured(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  return Boolean(url && key && url.startsWith("http") && !url.includes("placeholder"));
}

function createCacheClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key || !url.startsWith("http") || url.includes("placeholder")) {
    return null;
  }
  return createBrowserClient(url, key);
}

// ─── Raw Supabase fetchers (throw on DB error to prevent cache poisoning) ────

async function _fetchPlayers() {
  const supabase = createCacheClient();
  if (!supabase) return [] as Player[];
  const { data, error } = await supabase.from("players").select("*").order("name");
  if (error) {
    console.error("[data._fetchPlayers]", error);
    throw new Error("Failed to fetch players");
  }
  return (data ?? []) as Player[];
}

async function _fetchSessions() {
  const supabase = createCacheClient();
  if (!supabase) return [] as Session[];
  const { data, error } = await supabase
    .from("sessions")
    .select("*")
    .order("date", { ascending: false });
  if (error) {
    console.error("[data._fetchSessions]", error);
    throw new Error("Failed to fetch sessions");
  }
  return (data ?? []) as Session[];
}

async function _fetchRecentSessions() {
  const supabase = createCacheClient();
  if (!supabase) return [] as Session[];
  const { data, error } = await supabase
    .from("sessions")
    .select("*")
    .order("date", { ascending: false })
    .limit(5);
  if (error) {
    console.error("[data._fetchRecentSessions]", error);
    throw new Error("Failed to fetch recent sessions");
  }
  return (data ?? []) as Session[];
}

async function _fetchMatchCounts() {
  const supabase = createCacheClient();
  if (!supabase) return [] as { session_id: string }[];
  const { data, error } = await supabase.from("matches").select("session_id");
  if (error) {
    console.error("[data._fetchMatchCounts]", error);
    throw new Error("Failed to fetch match counts");
  }
  return (data ?? []) as { session_id: string }[];
}

async function _fetchCounts() {
  const supabase = createCacheClient();
  if (!supabase) {
    return { playerCount: 0, sessionCount: 0, matchCount: 0 };
  }
  const [pRes, sRes, mRes] = await Promise.all([
    supabase.from("players").select("id", { count: "exact", head: true }),
    supabase.from("sessions").select("id", { count: "exact", head: true }),
    supabase.from("matches").select("id", { count: "exact", head: true }),
  ]);
  if (pRes.error || sRes.error || mRes.error) {
    console.error("[data._fetchCounts]", pRes.error ?? sRes.error ?? mRes.error);
    throw new Error("Failed to fetch aggregate counts");
  }
  return {
    playerCount: pRes.count ?? 0,
    sessionCount: sRes.count ?? 0,
    matchCount: mRes.count ?? 0,
  };
}

async function _fetchMatchesWithDetails() {
  const supabase = createCacheClient();
  if (!supabase) return [];
  const { data, error } = await supabase
    .from("matches")
    .select(
      `*, session:sessions(date), games:match_games(*, pair1:pairs!match_games_pair1_id_fkey(*, player1:players!pairs_player1_id_fkey(*), player2:players!pairs_player2_id_fkey(*)), pair2:pairs!match_games_pair2_id_fkey(*, player1:players!pairs_player1_id_fkey(*), player2:players!pairs_player2_id_fkey(*)))`
    )
    .order("created_at", { ascending: false });
  if (error) {
    console.error("[data._fetchMatchesWithDetails]", error);
    throw new Error("Failed to fetch matches with details");
  }
  return data ?? [];
}

async function _fetchAnalyticsMatches() {
  const supabase = createCacheClient();
  if (!supabase) return [];
  const { data, error } = await supabase
    .from("matches")
    .select(
      `*, team1:teams!matches_team1_id_fkey(*), team2:teams!matches_team2_id_fkey(*), winning_team:teams!matches_winning_team_id_fkey(*), games:match_games(*, pair1:pairs!match_games_pair1_id_fkey(*, player1:players!pairs_player1_id_fkey(*), player2:players!pairs_player2_id_fkey(*)), pair2:pairs!match_games_pair2_id_fkey(*, player1:players!pairs_player1_id_fkey(*), player2:players!pairs_player2_id_fkey(*)), winning_pair:pairs!match_games_winning_pair_id_fkey(*, player1:players!pairs_player1_id_fkey(*), player2:players!pairs_player2_id_fkey(*)))`
    )
    .order("created_at", { ascending: false });
  if (error) {
    console.error("[data._fetchAnalyticsMatches]", error);
    throw new Error("Failed to fetch analytics matches");
  }
  return data ?? [];
}

// ─── Cached versions (server-side LRU, 60 s TTL, tagged for invalidation) ────

const cachedFetchPlayers = unstable_cache(_fetchPlayers, ["players"], {
  tags: [CACHE_TAGS.players],
  revalidate: DEFAULT_REVALIDATE,
});

const cachedFetchSessions = unstable_cache(_fetchSessions, ["sessions"], {
  tags: [CACHE_TAGS.sessions],
  revalidate: DEFAULT_REVALIDATE,
});

const cachedFetchRecentSessions = unstable_cache(_fetchRecentSessions, ["sessions-recent"], {
  tags: [CACHE_TAGS.sessions],
  revalidate: DEFAULT_REVALIDATE,
});

const cachedFetchMatchCounts = unstable_cache(_fetchMatchCounts, ["match-counts"], {
  tags: [CACHE_TAGS.matches],
  revalidate: DEFAULT_REVALIDATE,
});

const cachedFetchCounts = unstable_cache(_fetchCounts, ["counts"], {
  tags: [CACHE_TAGS.players, CACHE_TAGS.sessions, CACHE_TAGS.matches],
  revalidate: DEFAULT_REVALIDATE,
});

const cachedFetchMatchesWithDetails = unstable_cache(
  _fetchMatchesWithDetails,
  ["matches-with-details"],
  { tags: [CACHE_TAGS.matches], revalidate: DEFAULT_REVALIDATE }
);

const cachedFetchAnalyticsMatches = unstable_cache(
  _fetchAnalyticsMatches,
  ["analytics-matches"],
  { tags: [CACHE_TAGS.analytics, CACHE_TAGS.matches], revalidate: DEFAULT_REVALIDATE }
);

// ─── Public API — wrapped in React cache() for per-request deduplication ─────

export const getPlayers = cache(cachedFetchPlayers);
export const getSessions = cache(cachedFetchSessions);
export const getRecentSessions = cache(cachedFetchRecentSessions);
export const getMatchCounts = cache(cachedFetchMatchCounts);
export const getCounts = cache(cachedFetchCounts);
export const getMatchesWithDetails = cache(cachedFetchMatchesWithDetails);
export const getAnalyticsMatches = cache(cachedFetchAnalyticsMatches);

/** Per-request deduplicated lookup shared between generateMetadata and page. */
export const getPlayerById = cache(async (id: string): Promise<Player | null> => {
  const players = await getPlayers();
  return players.find((p) => p.id === id) ?? null;
});

/** Per-request deduplicated session header lookup shared with generateMetadata. */
export const getSessionById = cache(async (id: string): Promise<Session | null> => {
  const supabase = createCacheClient();
  if (!supabase) return null;
  const { data, error } = await supabase
    .from("sessions")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (error) {
    console.error("[data.getSessionById]", error);
    return null;
  }
  return (data as Session | null) ?? null;
});

// ─── Monthly leaderboard fetchers ────────────────────────────────────────────

async function _fetchSavedMonths() {
  const supabase = createCacheClient();
  if (!supabase) return [] as string[];
  const { data, error } = await supabase
    .from("monthly_snapshots")
    .select("month")
    .order("month", { ascending: false });
  if (error) {
    console.error("[data._fetchSavedMonths]", error);
    throw new Error("Failed to fetch saved months");
  }
  const seen = new Set<string>();
  for (const row of data ?? []) {
    seen.add((row.month as string).slice(0, 7));
  }
  return Array.from(seen);
}

async function _fetchMonthlyLeaderboard(yearMonth: string) {
  const supabase = createCacheClient();
  if (!supabase) return [] as MonthlyPlayerEntry[];
  const monthDate = `${yearMonth}-01`;
  const { data, error } = await supabase
    .from("monthly_snapshots")
    .select("*, player:players(*)")
    .eq("month", monthDate)
    .order("win_rate", { ascending: false });
  if (error) {
    console.error("[data._fetchMonthlyLeaderboard]", error);
    throw new Error("Failed to fetch monthly leaderboard");
  }

  return ((data ?? []) as MonthlyPlayerEntry[]).filter((row) => {
    const p = row.player;
    if (!p?.has_left) return true;
    const leftMonth = p.left_at ? String(p.left_at).slice(0, 7) : null;
    if (!leftMonth) return false;
    return yearMonth < leftMonth;
  });
}

const cachedFetchSavedMonths = unstable_cache(_fetchSavedMonths, ["saved-months"], {
  tags: [CACHE_TAGS.monthlySnapshots],
  revalidate: DEFAULT_REVALIDATE,
});

const cachedFetchMonthlyLeaderboard = unstable_cache(
  _fetchMonthlyLeaderboard,
  ["monthly-leaderboard"],
  { tags: [CACHE_TAGS.monthlySnapshots], revalidate: DEFAULT_REVALIDATE }
);

export const getSavedMonths = cache(cachedFetchSavedMonths);
export const getMonthlyLeaderboard = cache(cachedFetchMonthlyLeaderboard);

// ─── Session Schedule ─────────────────────────────────────────────────────────

export async function getSessionSchedule(sessionId: string) {
  const supabase = createCacheClient();
  if (!supabase) return [];
  const { data, error } = await supabase
    .from("session_schedule")
    .select(
      `*,
       t1_player1:players!session_schedule_t1_player1_id_fkey(*),
       t1_player2:players!session_schedule_t1_player2_id_fkey(*),
       t2_player1:players!session_schedule_t2_player1_id_fkey(*),
       t2_player2:players!session_schedule_t2_player2_id_fkey(*),
       sitting_out:players!session_schedule_sitting_out_player_id_fkey(*)`
    )
    .eq("session_id", sessionId)
    .order("match_order", { ascending: true });
  if (error) {
    console.error("[data.getSessionSchedule]", error);
    return [];
  }
  return data ?? [];
}
