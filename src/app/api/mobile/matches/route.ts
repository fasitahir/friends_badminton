import { z } from "zod";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createAdminClient } from "@/lib/supabase/admin";
import { getMobileAdmin } from "@/lib/mobile-auth";
import { json, preflight, readJson, revalidateAfterMatch, unauthorized } from "@/lib/mobile-api";
import { buildGames, checkPlayers, checkSets, matchFields, type SetIn } from "@/lib/mobile-match";
import { sanitizeDbError } from "@/lib/errors";

export const dynamic = "force-dynamic";

const bodySchema = z
  .object({
    /** Made on the phone when Save was pressed; the same upload is stored once. */
    client_ref: z.string().uuid(),
    ...matchFields,
    /** Save even if an identical match is already in this session. */
    force: z.boolean().optional(),
  })
  .superRefine(checkSets);

export function OPTIONS(request: Request) {
  return preflight(request);
}

/** Order-free description of a match's sets: who played whom and the score. */
function signature(sets: { a: string[]; b: string[]; sa: number; sb: number }[]) {
  return sets
    .map((s) => {
      const a = `${[...s.a].sort().join("+")}:${s.sa}`;
      const b = `${[...s.b].sort().join("+")}:${s.sb}`;
      return a < b ? `${a}|${b}` : `${b}|${a}`;
    })
    .join(";");
}

type ExistingMatch = {
  id: string;
  created_by: string | null;
  games: {
    game_number: number;
    pair1_score: number;
    pair2_score: number;
    pair1: { player1_id: string; player2_id: string | null } | null;
    pair2: { player1_id: string; player2_id: string | null } | null;
  }[];
};

/** Another admin may have entered the same real match from their own phone. */
async function findSameMatch(supabase: SupabaseClient, sessionId: string, sets: SetIn[]) {
  const { data } = await supabase
    .from("matches")
    .select(
      "id, created_by, games:match_games(game_number, pair1_score, pair2_score, pair1:pairs!match_games_pair1_id_fkey(player1_id, player2_id), pair2:pairs!match_games_pair2_id_fkey(player1_id, player2_id))"
    )
    .eq("session_id", sessionId);

  const wanted = signature(sets.map((s) => ({ a: s.side1, b: s.side2, sa: s.score1, sb: s.score2 })));
  const ids = (p: { player1_id: string; player2_id: string | null } | null) =>
    p ? ([p.player1_id, p.player2_id].filter(Boolean) as string[]) : [];

  for (const m of (data ?? []) as unknown as ExistingMatch[]) {
    if (m.games.length !== sets.length) continue;
    const games = [...m.games].sort((x, y) => x.game_number - y.game_number);
    const sig = signature(games.map((g) => ({ a: ids(g.pair1), b: ids(g.pair2), sa: g.pair1_score, sb: g.pair2_score })));
    if (sig === wanted) return m;
  }
  return null;
}

/**
 * Record a match. Elo is updated by record_match_with_elo, exactly as on the
 * website, wrapped in record_match_once so a repeated upload is stored once.
 */
export async function POST(request: Request) {
  const admin = await getMobileAdmin(request);
  if (!admin) return unauthorized(request);

  const parsed = bodySchema.safeParse(await readJson(request));
  if (!parsed.success) {
    return json(request, { error: parsed.error.issues[0].message }, 400);
  }
  const m = parsed.data;
  const supabase = createAdminClient();

  // Fast path for a repeated upload.
  const { data: already } = await supabase.from("matches").select("id").eq("client_ref", m.client_ref).maybeSingle();
  if (already) return json(request, { matchId: already.id, alreadySaved: true });

  const { data: session } = await supabase.from("sessions").select("id").eq("id", m.session_id).maybeSingle();
  if (!session) return json(request, { error: "That session no longer exists." }, 404);
  const missing = await checkPlayers(supabase, m.sets);
  if (missing) return json(request, { error: missing }, 400);

  if (!m.force) {
    const same = await findSameMatch(supabase, m.session_id, m.sets);
    if (same) {
      let by: string | null = null;
      if (same.created_by) {
        const { data: who } = await supabase.from("admins").select("username").eq("id", same.created_by).maybeSingle();
        by = who?.username ?? null;
      }
      return json(request, { error: "This match is already recorded.", duplicate: { matchId: same.id, recordedBy: by } }, 409);
    }
  }

  let games;
  try {
    games = await buildGames(supabase, m.session_id, m.sets);
  } catch (err) {
    return json(request, { error: sanitizeDbError(err, "Could not prepare the sets.", "mobile.matches.buildGames") }, 500);
  }

  const { data, error } = await supabase.rpc("record_match_once", {
    p_client_ref: m.client_ref,
    p_session_id: m.session_id,
    p_best_of: m.best_of,
    p_games: games,
    p_match_type: m.match_type,
    p_is_ranked: m.is_ranked,
    p_created_by: admin.id,
  });
  if (error) {
    return json(request, { error: sanitizeDbError(error, "Could not save the match.", "mobile.matches.POST") }, 500);
  }

  const row = (Array.isArray(data) ? data[0] : data) as { saved_match_id: string; already_saved: boolean } | null;
  if (!row) return json(request, { error: "The match was not saved." }, 500);

  revalidateAfterMatch(m.session_id);
  return json(request, { matchId: row.saved_match_id, alreadySaved: row.already_saved }, row.already_saved ? 200 : 201);
}
