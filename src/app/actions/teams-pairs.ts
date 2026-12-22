"use server";

import { getIsAdmin } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { sanitizeDbError } from "@/lib/errors";
import { revalidateSessionDetail } from "@/lib/revalidation";
import { pairSchema, teamSchema, uuidSchema } from "@/lib/validations";

export async function createTeam(sessionId: string, name: string, playerIds: string[]) {
  if (!(await getIsAdmin())) return { error: "Unauthorized" };

  const parsed = teamSchema.safeParse({
    session_id: sessionId,
    name,
    player_ids: playerIds,
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0].message };
  }

  const supabase = createAdminClient();

  const { data: team, error: teamError } = await supabase
    .from("teams")
    .insert({ session_id: parsed.data.session_id, name: parsed.data.name })
    .select("id")
    .single();

  if (teamError || !team) {
    return { error: sanitizeDbError(teamError, "Could not create team.", "createTeam") };
  }

  if (parsed.data.player_ids.length > 0) {
    const members = Array.from(new Set(parsed.data.player_ids)).map((pid) => ({
      team_id: team.id,
      player_id: pid,
    }));

    const { error: memberError } = await supabase.from("team_members").insert(members);

    if (memberError) {
      await supabase.from("teams").delete().eq("id", team.id);
      return { error: sanitizeDbError(memberError, "Could not add team members.", "createTeam.members") };
    }
  }

  revalidateSessionDetail(parsed.data.session_id);
  return { success: true, teamId: team.id };
}

export async function deleteTeam(teamId: string, sessionId: string) {
  if (!(await getIsAdmin())) return { error: "Unauthorized" };

  const teamParsed = uuidSchema.safeParse(teamId);
  const sessionParsed = uuidSchema.safeParse(sessionId);
  if (!teamParsed.success || !sessionParsed.success) {
    return { error: "Invalid identifier" };
  }

  const supabase = createAdminClient();
  const { error } = await supabase
    .from("teams")
    .delete()
    .eq("id", teamParsed.data)
    .eq("session_id", sessionParsed.data);

  if (error) {
    return { error: sanitizeDbError(error, "Could not delete team.", "deleteTeam") };
  }

  revalidateSessionDetail(sessionParsed.data);
  return { success: true };
}

export async function createPair(
  sessionId: string,
  player1Id: string,
  player2Id?: string | null
) {
  if (!(await getIsAdmin())) return { error: "Unauthorized" };

  const parsed = pairSchema.safeParse({
    session_id: sessionId,
    player1_id: player1Id,
    player2_id: player2Id || null,
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0].message };
  }

  // Normalize order for doubles consistency
  let p1 = parsed.data.player1_id;
  let p2 = parsed.data.player2_id ?? null;
  if (p2) {
    [p1, p2] = [p1, p2].sort() as [string, string];
  }

  const supabase = createAdminClient();

  // Guard against duplicate singles pairs (Postgres UNIQUE treats NULL <> NULL)
  if (!p2) {
    const { data: existingSingle } = await supabase
      .from("pairs")
      .select("id")
      .eq("session_id", parsed.data.session_id)
      .eq("player1_id", p1)
      .is("player2_id", null)
      .maybeSingle();

    if (existingSingle) {
      return { error: "This singles player entry already exists in this session" };
    }
  }

  const { data, error } = await supabase
    .from("pairs")
    .insert({
      player1_id: p1,
      player2_id: p2,
      session_id: parsed.data.session_id,
    })
    .select("id")
    .single();

  if (error || !data) {
    if (error?.code === "23505") {
      return { error: "This pair already exists in this session" };
    }
    return { error: sanitizeDbError(error, "Could not create pair.", "createPair") };
  }

  revalidateSessionDetail(parsed.data.session_id);
  return { success: true, pairId: data.id };
}

export async function deletePair(pairId: string, sessionId: string) {
  if (!(await getIsAdmin())) return { error: "Unauthorized" };

  const pairParsed = uuidSchema.safeParse(pairId);
  const sessionParsed = uuidSchema.safeParse(sessionId);
  if (!pairParsed.success || !sessionParsed.success) {
    return { error: "Invalid identifier" };
  }

  const supabase = createAdminClient();

  // P0 fix: check exact `count` (NOT `data`, which is always null with head: true)
  // via parameterized .eq() queries rather than string-interpolated .or().
  const [
    { count: asPair1Count, error: err1 },
    { count: asPair2Count, error: err2 },
  ] = await Promise.all([
    supabase
      .from("match_games")
      .select("id", { count: "exact", head: true })
      .eq("pair1_id", pairParsed.data),
    supabase
      .from("match_games")
      .select("id", { count: "exact", head: true })
      .eq("pair2_id", pairParsed.data),
  ]);

  if (err1 || err2) {
    return {
      error: sanitizeDbError(err1 ?? err2, "Could not verify pair usage.", "deletePair.check"),
    };
  }

  if ((asPair1Count ?? 0) + (asPair2Count ?? 0) > 0) {
    return {
      error: "Cannot delete pair — it is used in matches. Delete those matches first.",
    };
  }

  const { error } = await supabase
    .from("pairs")
    .delete()
    .eq("id", pairParsed.data)
    .eq("session_id", sessionParsed.data);

  if (error) {
    return { error: sanitizeDbError(error, "Could not delete pair.", "deletePair") };
  }

  revalidateSessionDetail(sessionParsed.data);
  return { success: true };
}
