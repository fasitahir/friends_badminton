import type { NextRequest } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";
import { getMobileAdmin } from "@/lib/mobile-auth";
import { json, preflight, readJson, revalidateAfterMatch, unauthorized } from "@/lib/mobile-api";
import { buildGames, checkPlayers, checkSets, matchFields } from "@/lib/mobile-match";
import { sanitizeDbError } from "@/lib/errors";

export const dynamic = "force-dynamic";

const editSchema = z.object(matchFields).superRefine(checkSets);

export function OPTIONS(request: Request) {
  return preflight(request);
}

/**
 * Replace a match's sets: add the set just played, or fix a score. Uses
 * update_match_with_elo, the same function as the website's edit, so Elo is
 * recalculated. Sending the same edit twice leaves the same result.
 */
export async function PATCH(request: NextRequest, ctx: RouteContext<"/api/mobile/matches/[id]">) {
  const admin = await getMobileAdmin(request);
  if (!admin) return unauthorized(request);

  const { id } = await ctx.params;
  if (!z.string().uuid().safeParse(id).success) {
    return json(request, { error: "Unknown match." }, 400);
  }

  const parsed = editSchema.safeParse(await readJson(request));
  if (!parsed.success) {
    return json(request, { error: parsed.error.issues[0].message }, 400);
  }
  const m = parsed.data;
  const supabase = createAdminClient();

  const { data: match } = await supabase.from("matches").select("session_id").eq("id", id).maybeSingle();
  if (!match) return json(request, { error: "That match was deleted." }, 404);

  const missing = await checkPlayers(supabase, m.sets);
  if (missing) return json(request, { error: missing }, 400);

  let games;
  try {
    // Pairs belong to the match's own session, whatever the app sent.
    games = await buildGames(supabase, match.session_id, m.sets);
  } catch (err) {
    return json(request, { error: sanitizeDbError(err, "Could not prepare the sets.", "mobile.matches.PATCH.buildGames") }, 500);
  }

  const { error } = await supabase.rpc("update_match_with_elo", {
    p_match_id: id,
    p_best_of: m.best_of,
    p_team1_id: null,
    p_team2_id: null,
    p_winning_team_id: null,
    p_games: games,
    p_match_type: m.match_type,
    p_is_ranked: m.is_ranked,
  });
  if (error) {
    return json(request, { error: sanitizeDbError(error, "Could not update the match.", "mobile.matches.PATCH") }, 500);
  }

  const { error: trackError } = await supabase
    .from("matches")
    .update({ updated_by: admin.id, updated_at: new Date().toISOString() })
    .eq("id", id);
  // The edit is saved; only the "edited by" note failed.
  if (trackError) console.error("Failed to record updated_by for match", id, trackError);

  revalidateAfterMatch(match.session_id);
  return json(request, { ok: true });
}

/** Delete a match and roll back its Elo changes (delete_match_with_elo), as the website does. */
export async function DELETE(request: NextRequest, ctx: RouteContext<"/api/mobile/matches/[id]">) {
  if (!(await getMobileAdmin(request))) return unauthorized(request);

  const { id } = await ctx.params;
  if (!z.string().uuid().safeParse(id).success) {
    return json(request, { error: "Unknown match." }, 400);
  }

  const supabase = createAdminClient();
  const { data: match } = await supabase.from("matches").select("session_id").eq("id", id).maybeSingle();
  if (!match) return json(request, { error: "That match was already removed." }, 404);

  const { error } = await supabase.rpc("delete_match_with_elo", { p_match_id: id });
  if (error) {
    return json(request, { error: sanitizeDbError(error, "Could not delete the match.", "mobile.matches.DELETE") }, 500);
  }

  revalidateAfterMatch(match.session_id);
  return json(request, { ok: true });
}
