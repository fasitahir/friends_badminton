"use server";

import { getIsAdmin } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { sanitizeDbError } from "@/lib/errors";
import { revalidateSessionDetail } from "@/lib/revalidation";
import { saveScheduleSchema, uuidSchema, type ScheduleMatchInput } from "@/lib/validations";

export type { ScheduleMatchInput };

export async function saveSessionSchedule(
  sessionId: string,
  matches: ScheduleMatchInput[]
) {
  if (!(await getIsAdmin())) return { error: "Unauthorized" };

  const parsed = saveScheduleSchema.safeParse({
    session_id: sessionId,
    matches,
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0].message };
  }

  const validSessionId = parsed.data.session_id;
  const validMatches = parsed.data.matches;
  const supabase = createAdminClient();

  const { error: delErr } = await supabase
    .from("session_schedule")
    .delete()
    .eq("session_id", validSessionId);

  if (delErr) {
    return { error: sanitizeDbError(delErr, "Could not update schedule.", "saveSessionSchedule.delete") };
  }

  if (validMatches.length === 0) {
    revalidateSessionDetail(validSessionId);
    return { success: true };
  }

  const rows = validMatches.map((m) => ({
    session_id: validSessionId,
    match_order: m.match_order,
    t1_player1_id: m.t1_player1_id,
    t1_player2_id: m.t1_player2_id,
    t2_player1_id: m.t2_player1_id,
    t2_player2_id: m.t2_player2_id,
    sitting_out_player_id: m.sitting_out_player_id,
  }));

  const { error: insErr } = await supabase.from("session_schedule").insert(rows);
  if (insErr) {
    return { error: sanitizeDbError(insErr, "Could not save schedule.", "saveSessionSchedule.insert") };
  }

  // Auto-create normalized pairs for all pairings in the schedule.
  const pairSet = new Set<string>();
  const pairRows: { session_id: string; player1_id: string; player2_id: string }[] = [];

  for (const m of validMatches) {
    const addPair = (a: string, b: string) => {
      const [p1, p2] = [a, b].sort();
      const key = `${p1}|${p2}`;
      if (!pairSet.has(key)) {
        pairSet.add(key);
        pairRows.push({ session_id: validSessionId, player1_id: p1, player2_id: p2 });
      }
    };
    addPair(m.t1_player1_id, m.t1_player2_id);
    addPair(m.t2_player1_id, m.t2_player2_id);
  }

  if (pairRows.length > 0) {
    const { error: pairErr } = await supabase
      .from("pairs")
      .upsert(pairRows, {
        onConflict: "player1_id,player2_id,session_id",
        ignoreDuplicates: true,
      });
    if (pairErr) {
      return { error: sanitizeDbError(pairErr, "Could not create schedule pairs.", "saveSessionSchedule.pairs") };
    }
  }

  revalidateSessionDetail(validSessionId);
  return { success: true };
}

export async function deleteSessionSchedule(sessionId: string) {
  if (!(await getIsAdmin())) return { error: "Unauthorized" };

  const parsed = uuidSchema.safeParse(sessionId);
  if (!parsed.success) return { error: "Invalid session ID" };

  const supabase = createAdminClient();
  const { error } = await supabase
    .from("session_schedule")
    .delete()
    .eq("session_id", parsed.data);

  if (error) {
    return { error: sanitizeDbError(error, "Could not clear schedule.", "deleteSessionSchedule") };
  }

  revalidateSessionDetail(parsed.data);
  return { success: true };
}
