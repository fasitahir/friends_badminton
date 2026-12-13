import "server-only";

import { z } from "zod";
import type { SupabaseClient } from "@supabase/supabase-js";

/** Shared by recording (POST /api/mobile/matches) and editing (PATCH /api/mobile/matches/:id). */

const uuid = z.string().uuid();

// Each set names its own players, so team matches can change pairs every set.
export const setSchema = z.object({
  side1: z.array(uuid).min(1).max(2),
  side2: z.array(uuid).min(1).max(2),
  score1: z.number().int().min(0).max(99),
  score2: z.number().int().min(0).max(99),
});

export type SetIn = z.infer<typeof setSchema>;

export const matchFields = {
  session_id: uuid,
  match_type: z.enum(["doubles", "singles"]),
  is_ranked: z.boolean().default(true),
  best_of: z.number().int().min(1).max(15).refine((n) => n % 2 === 1, "Best of must be an odd number"),
  sets: z.array(setSchema).min(1, "Add at least one set"),
};

export function checkSets(
  m: { match_type: "doubles" | "singles"; best_of: number; sets: SetIn[] },
  ctx: z.RefinementCtx
) {
  const size = m.match_type === "doubles" ? 2 : 1;
  if (m.sets.length > m.best_of) {
    ctx.addIssue({ code: "custom", message: `A best of ${m.best_of} has at most ${m.best_of} sets` });
  }
  m.sets.forEach((s, i) => {
    const n = i + 1;
    if (s.side1.length !== size || s.side2.length !== size) {
      ctx.addIssue({ code: "custom", message: `Set ${n}: pick ${size} player${size > 1 ? "s" : ""} per side` });
    }
    if (new Set([...s.side1, ...s.side2]).size !== s.side1.length + s.side2.length) {
      ctx.addIssue({ code: "custom", message: `Set ${n}: a player can only be on court once` });
    }
    if (s.score1 === s.score2) {
      ctx.addIssue({ code: "custom", message: `Set ${n}: a set can't end level` });
    }
  });
}

/** All players exist? Returns an error message, or null. */
export async function checkPlayers(supabase: SupabaseClient, sets: SetIn[]): Promise<string | null> {
  const ids = [...new Set(sets.flatMap((s) => [...s.side1, ...s.side2]))];
  const { data } = await supabase.from("players").select("id").in("id", ids);
  return (data ?? []).length === ids.length ? null : "One of the players no longer exists.";
}

/**
 * Find this session's pair for these players, or create it. Matches the
 * website: doubles pairs store their two ids sorted; singles leave player2 empty.
 */
async function pairFor(supabase: SupabaseClient, sessionId: string, ids: string[]): Promise<string> {
  const [p1, p2] = ids.length === 2 ? [...ids].sort() : [ids[0], null];

  const find = async () => {
    let q = supabase.from("pairs").select("id").eq("session_id", sessionId).eq("player1_id", p1);
    q = p2 ? q.eq("player2_id", p2) : q.is("player2_id", null);
    const { data } = await q.limit(1).maybeSingle();
    return data?.id as string | undefined;
  };

  const existing = await find();
  if (existing) return existing;

  const { data, error } = await supabase
    .from("pairs")
    .insert({ session_id: sessionId, player1_id: p1, player2_id: p2 })
    .select("id")
    .single();
  if (data) return data.id;

  // Another request created the same pair a moment ago.
  if (error?.code === "23505") {
    const again = await find();
    if (again) return again;
  }
  throw new Error(error?.message ?? "Could not create pair");
}

/** Sets as match_games rows for record_match_with_elo / update_match_with_elo. */
export async function buildGames(supabase: SupabaseClient, sessionId: string, sets: SetIn[]) {
  const games = [];
  for (const [i, s] of sets.entries()) {
    const pair1 = await pairFor(supabase, sessionId, s.side1);
    const pair2 = await pairFor(supabase, sessionId, s.side2);
    games.push({
      game_number: i + 1,
      pair1_id: pair1,
      pair2_id: pair2,
      pair1_score: s.score1,
      pair2_score: s.score2,
      winning_pair_id: s.score1 > s.score2 ? pair1 : pair2,
    });
  }
  return games;
}
