"use server";

import { getAdmin, getIsAdmin } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { sanitizeDbError } from "@/lib/errors";
import { revalidateMatches } from "@/lib/revalidation";
import { matchGameInputSchema, matchSchema, uuidSchema, type MatchGameInput } from "@/lib/validations";

type MatchPayload = {
  session_id: string;
  match_type?: "singles" | "doubles";
  is_ranked?: boolean;
  best_of: number;
  team1_id?: string | null;
  team2_id?: string | null;
  winning_team_id?: string | null;
  games?: MatchGameInput[];
};

function validateGames(games?: MatchGameInput[]) {
  if (!games || games.length === 0) {
    return { ok: true as const, data: [] as MatchGameInput[] };
  }
  const validated: MatchGameInput[] = [];
  for (const game of games) {
    const parsed = matchGameInputSchema.safeParse(game);
    if (!parsed.success) {
      return {
        ok: false as const,
        error: `Set ${game.game_number}: ${parsed.error.issues[0].message}`,
      };
    }
    const g = parsed.data;
    const winning_pair_id = g.pair1_score > g.pair2_score ? g.pair1_id : g.pair2_id;
    validated.push({ ...g, winning_pair_id });
  }
  return { ok: true as const, data: validated };
}

export async function createMatch(data: MatchPayload) {
  const admin = await getAdmin();
  if (!admin) return { error: "Unauthorized" };

  const parsed = matchSchema.safeParse(data);
  if (!parsed.success) {
    return { error: parsed.error.issues[0].message };
  }

  const gamesResult = validateGames(data.games);
  if (!gamesResult.ok) {
    return { error: gamesResult.error };
  }

  const supabase = createAdminClient();
  const { data: matchId, error: matchError } = await supabase.rpc("record_match_with_elo", {
    p_session_id: parsed.data.session_id,
    p_best_of: parsed.data.best_of,
    p_team1_id: parsed.data.team1_id || null,
    p_team2_id: parsed.data.team2_id || null,
    p_winning_team_id: parsed.data.winning_team_id || null,
    p_games: gamesResult.data,
    p_match_type: parsed.data.match_type || "doubles",
    p_is_ranked: parsed.data.is_ranked ?? true,
  });

  if (matchError) {
    return { error: sanitizeDbError(matchError, "Could not record match.", "createMatch") };
  }

  const { error: trackError } = await supabase
    .from("matches")
    .update({ created_by: admin.id })
    .eq("id", matchId);
  if (trackError) {
    console.error("[createMatch] Failed to record created_by for match", matchId, trackError);
  }

  revalidateMatches(parsed.data.session_id);
  return { success: true, matchId };
}

export async function updateMatch(matchId: string, data: MatchPayload) {
  const admin = await getAdmin();
  if (!admin) return { error: "Unauthorized" };

  const idParsed = uuidSchema.safeParse(matchId);
  if (!idParsed.success) return { error: "Invalid match ID" };

  const parsed = matchSchema.safeParse(data);
  if (!parsed.success) {
    return { error: parsed.error.issues[0].message };
  }

  const gamesResult = validateGames(data.games);
  if (!gamesResult.ok) {
    return { error: gamesResult.error };
  }

  const supabase = createAdminClient();
  const { error: matchError } = await supabase.rpc("update_match_with_elo", {
    p_match_id: idParsed.data,
    p_best_of: parsed.data.best_of,
    p_team1_id: parsed.data.team1_id || null,
    p_team2_id: parsed.data.team2_id || null,
    p_winning_team_id: parsed.data.winning_team_id || null,
    p_games: gamesResult.data,
    p_match_type: parsed.data.match_type || "doubles",
    p_is_ranked: parsed.data.is_ranked ?? true,
  });

  if (matchError) {
    return { error: sanitizeDbError(matchError, "Could not update match.", "updateMatch") };
  }

  const { error: trackError } = await supabase
    .from("matches")
    .update({ updated_by: admin.id, updated_at: new Date().toISOString() })
    .eq("id", idParsed.data);
  if (trackError) {
    console.error("[updateMatch] Failed to record updated_by for match", idParsed.data, trackError);
  }

  revalidateMatches(parsed.data.session_id);
  return { success: true };
}

export async function deleteMatch(matchId: string, sessionId: string) {
  if (!(await getIsAdmin())) return { error: "Unauthorized" };

  const matchParsed = uuidSchema.safeParse(matchId);
  const sessionParsed = uuidSchema.safeParse(sessionId);
  if (!matchParsed.success || !sessionParsed.success) {
    return { error: "Invalid identifier" };
  }

  const supabase = createAdminClient();
  const { error } = await supabase.rpc("delete_match_with_elo", {
    p_match_id: matchParsed.data,
  });

  if (error) {
    return { error: sanitizeDbError(error, "Could not delete match.", "deleteMatch") };
  }

  revalidateMatches(sessionParsed.data);
  return { success: true };
}
