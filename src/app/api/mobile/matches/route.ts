import { z } from "zod";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createAdminClient } from "@/lib/supabase/admin";
import { getMobileAdmin } from "@/lib/mobile-auth";
import { json, preflight, readJson, revalidateAfterMatch, unauthorized } from "@/lib/mobile-api";

export const dynamic = "force-dynamic";

const uuid = z.string().uuid();

// Each set names its own players, so team matches can change pairs every set.
const setSchema = z.object({
  side1: z.array(uuid).min(1).max(2),
  side2: z.array(uuid).min(1).max(2),
  score1: z.number().int().min(0).max(99),
  score2: z.number().int().min(0).max(99),
});

const bodySchema = z
  .object({
    /** Made on the phone when Save was pressed; the same upload is stored once. */
    client_ref: uuid,
    session_id: uuid,
    match_type: z.enum(["doubles", "singles"]),
    is_ranked: z.boolean().default(true),
    best_of: z.number().int().min(1).max(15).refine((n) => n % 2 === 1, "Best of must be an odd number"),
    sets: z.array(setSchema).min(1, "Add at least one set"),
    /** Save even if an identical match is already in this session. */
    force: z.boolean().optional(),
  })
  .superRefine((m, ctx) => {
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
  });

type SetIn = z.infer<typeof setSchema>;

export function OPTIONS(request: Request) {
  return preflight(request);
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

  const playerIds = [...new Set(m.sets.flatMap((s) => [...s.side1, ...s.side2]))];
  const [{ data: session }, { data: players }] = await Promise.all([
    supabase.from("sessions").select("id").eq("id", m.session_id).maybeSingle(),
    supabase.from("players").select("id").in("id", playerIds),
  ]);
  if (!session) return json(request, { error: "That session no longer exists." }, 404);
  if ((players ?? []).length !== playerIds.length) {
    return json(request, { error: "One of the players no longer exists." }, 400);
  }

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
    games = [];
    for (const [i, s] of m.sets.entries()) {
      const pair1 = await pairFor(supabase, m.session_id, s.side1);
      const pair2 = await pairFor(supabase, m.session_id, s.side2);
      games.push({
        game_number: i + 1,
        pair1_id: pair1,
        pair2_id: pair2,
        pair1_score: s.score1,
        pair2_score: s.score2,
        winning_pair_id: s.score1 > s.score2 ? pair1 : pair2,
      });
    }
  } catch (err) {
    return json(request, { error: err instanceof Error ? err.message : "Could not prepare the sets" }, 500);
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
  if (error) return json(request, { error: error.message }, 500);

  const row = (Array.isArray(data) ? data[0] : data) as { saved_match_id: string; already_saved: boolean } | null;
  if (!row) return json(request, { error: "The match was not saved." }, 500);

  revalidateAfterMatch(m.session_id);
  return json(request, { matchId: row.saved_match_id, alreadySaved: row.already_saved }, row.already_saved ? 200 : 201);
}
