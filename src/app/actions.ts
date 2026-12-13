"use server";

import { revalidatePath } from "next/cache";
import { getAdmin, getIsAdmin, createAdminSession, deleteAdminSession } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { matchMonth, type MonthlyGame, type MonthlyMatch } from "@/lib/monthly";

export async function login(formData: FormData) {
  const username = formData.get("username");
  const password = formData.get("password");

  if (typeof username !== "string" || typeof password !== "string" || !username || !password) {
    return { error: "Username and password are required" };
  }

  const supabase = createAdminClient();

  // Password is checked inside Postgres against a bcrypt hash (migration 014).
  const { data, error } = await supabase.rpc("verify_admin_login", {
    p_username: username.trim(),
    p_password: password,
  });

  const admin = Array.isArray(data) ? data[0] : null;
  if (error || !admin) {
    return { error: "Invalid username or password" };
  }

  await createAdminSession({ id: admin.id, username: admin.username, role: admin.role });

  return { success: true };
}

export async function logout() {
  await deleteAdminSession();
}
import {
  playerSchema,
  sessionSchema,
  matchSchema,
  matchGameSchema,
} from "@/lib/validations";

// ==================== PLAYER ACTIONS ====================

export async function createPlayer(formData: FormData) {
  if (!(await getIsAdmin())) return { error: "Unauthorized" };

  const supabase = createAdminClient();

  const hasLeft = formData.get("has_left") === "on";
  const leftAtRaw = formData.get("left_at");
  const leftAt = hasLeft
    ? (typeof leftAtRaw === "string" && leftAtRaw.trim() ? leftAtRaw.trim() : new Date().toISOString().slice(0, 10))
    : null;

  const parsed = playerSchema.safeParse({
    name: formData.get("name"),
    nickname: formData.get("nickname") || null,
    is_temporary: formData.get("is_temporary") === "on",
    has_left: hasLeft,
    left_at: leftAt,
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0].message };
  }

  const { error } = await supabase.from("players").insert(parsed.data);

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/players");
  revalidatePath("/");
  return { success: true };
}

export async function updatePlayer(id: string, formData: FormData) {
  if (!(await getIsAdmin())) return { error: "Unauthorized" };

  const supabase = createAdminClient();

  const hasLeft = formData.get("has_left") === "on";
  const leftAtRaw = formData.get("left_at");
  const leftAt = hasLeft
    ? (typeof leftAtRaw === "string" && leftAtRaw.trim() ? leftAtRaw.trim() : new Date().toISOString().slice(0, 10))
    : null;

  const parsed = playerSchema.safeParse({
    name: formData.get("name"),
    nickname: formData.get("nickname") || null,
    is_temporary: formData.get("is_temporary") === "on",
    has_left: hasLeft,
    left_at: leftAt,
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0].message };
  }

  const { error } = await supabase
    .from("players")
    .update(parsed.data)
    .eq("id", id);

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/players");
  revalidatePath(`/players/${id}`);
  revalidatePath("/analytics");
  revalidatePath("/");
  return { success: true };
}

export async function deletePlayer(id: string) {
  if (!(await getIsAdmin())) return { error: "Unauthorized" };

  const supabase = createAdminClient();

  const { error } = await supabase.from("players").delete().eq("id", id);

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/players");
  revalidatePath("/");
  revalidatePath("/analytics");
  return { success: true };
}

// ==================== SESSION ACTIONS ====================

export async function createSession(formData: FormData) {
  if (!(await getIsAdmin())) return { error: "Unauthorized" };

  const supabase = createAdminClient();

  const parsed = sessionSchema.safeParse({
    name: formData.get("name"),
    date: formData.get("date"),
    notes: formData.get("notes") || null,
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0].message };
  }

  const { data, error } = await supabase
    .from("sessions")
    .insert(parsed.data)
    .select()
    .single();

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/sessions");
  revalidatePath("/");
  return { success: true, sessionId: data.id };
}

export async function updateSession(id: string, formData: FormData) {
  if (!(await getIsAdmin())) return { error: "Unauthorized" };

  const supabase = createAdminClient();

  const parsed = sessionSchema.safeParse({
    name: formData.get("name"),
    date: formData.get("date"),
    notes: formData.get("notes") || null,
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0].message };
  }

  const { error } = await supabase
    .from("sessions")
    .update(parsed.data)
    .eq("id", id);

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/sessions");
  revalidatePath(`/sessions/${id}`);
  return { success: true };
}

export async function deleteSession(id: string) {
  if (!(await getIsAdmin())) return { error: "Unauthorized" };

  const supabase = createAdminClient();

  const { error } = await supabase.rpc("delete_session_with_elo", {
    p_session_id: id,
  });

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/sessions");
  revalidatePath("/");
  revalidatePath("/analytics");
  revalidatePath("/players");
  return { success: true };
}

// ==================== TEAM ACTIONS ====================

export async function createTeam(sessionId: string, name: string, playerIds: string[]) {
  if (!(await getIsAdmin())) return { error: "Unauthorized" };

  const supabase = createAdminClient();

  // Create team
  const { data: team, error: teamError } = await supabase
    .from("teams")
    .insert({ session_id: sessionId, name })
    .select()
    .single();

  if (teamError) {
    return { error: teamError.message };
  }

  // Add members
  if (playerIds.length > 0) {
    const members = playerIds.map((pid) => ({
      team_id: team.id,
      player_id: pid,
    }));

    const { error: memberError } = await supabase
      .from("team_members")
      .insert(members);

    if (memberError) {
      // Rollback team
      await supabase.from("teams").delete().eq("id", team.id);
      return { error: memberError.message };
    }
  }

  revalidatePath(`/sessions/${sessionId}`);
  return { success: true, teamId: team.id };
}

export async function deleteTeam(teamId: string, sessionId: string) {
  if (!(await getIsAdmin())) return { error: "Unauthorized" };

  const supabase = createAdminClient();

  const { error } = await supabase.from("teams").delete().eq("id", teamId);

  if (error) {
    return { error: error.message };
  }

  revalidatePath(`/sessions/${sessionId}`);
  return { success: true };
}

// ==================== PAIR ACTIONS ====================

export async function createPair(
  sessionId: string,
  player1Id: string,
  player2Id?: string | null
) {
  if (!(await getIsAdmin())) return { error: "Unauthorized" };

  const supabase = createAdminClient();

  if (player2Id && player1Id === player2Id) {
    return { error: "A player cannot be paired with themselves" };
  }

  // Normalize order for consistency
  let p1 = player1Id;
  let p2 = player2Id || null;
  if (p2) {
    [p1, p2] = [player1Id, p2].sort() as [string, string];
  }

  const { data, error } = await supabase
    .from("pairs")
    .insert({
      player1_id: p1,
      player2_id: p2,
      session_id: sessionId,
    })
    .select()
    .single();

  if (error) {
    if (error.code === "23505") {
      return { error: "This pair already exists in this session" };
    }
    return { error: error.message };
  }

  revalidatePath(`/sessions/${sessionId}`);
  return { success: true, pairId: data.id };
}

export async function deletePair(pairId: string, sessionId: string) {
  if (!(await getIsAdmin())) return { error: "Unauthorized" };

  const supabase = createAdminClient();

  // Check if pair is used in any match_games
  const { data: matchCount } = await supabase
    .from("match_games")
    .select("id", { count: "exact", head: true })
    .or(`pair1_id.eq.${pairId},pair2_id.eq.${pairId}`);

  if (matchCount && matchCount.length > 0) {
    return { error: "Cannot delete pair — it is used in matches. Delete the matches first." };
  }

  const { error } = await supabase.from("pairs").delete().eq("id", pairId);

  if (error) {
    return { error: error.message };
  }

  revalidatePath(`/sessions/${sessionId}`);
  return { success: true };
}

// ==================== MATCH ACTIONS ====================

export async function createMatch(data: {
  session_id: string;
  match_type?: "singles" | "doubles";
  is_ranked?: boolean;
  best_of: number;
  team1_id?: string | null;
  team2_id?: string | null;
  winning_team_id?: string | null;
  games?: { game_number: number; pair1_id: string; pair2_id: string; pair1_score: number; pair2_score: number; winning_pair_id?: string | null }[];
}) {
  if (!(await getIsAdmin())) return { error: "Unauthorized" };

  const supabase = createAdminClient();

  const parsed = matchSchema.safeParse(data);
  if (!parsed.success) {
    return { error: parsed.error.issues[0].message };
  }

  if (data.games && data.games.length > 0) {
    for (const game of data.games) {
      const gameParsed = matchGameSchema.safeParse({ ...game, match_id: "00000000-0000-0000-0000-000000000000" });
      if (!gameParsed.success) {
        return { error: `Game ${game.game_number}: ${gameParsed.error.issues[0].message}` };
      }
    }
  }

  const { data: matchId, error: matchError } = await supabase.rpc("record_match_with_elo", {
    p_session_id: parsed.data.session_id,
    p_best_of: parsed.data.best_of,
    p_team1_id: parsed.data.team1_id || null,
    p_team2_id: parsed.data.team2_id || null,
    p_winning_team_id: parsed.data.winning_team_id || null,
    p_games: data.games || [],
    p_match_type: parsed.data.match_type || "doubles",
    p_is_ranked: parsed.data.is_ranked ?? true,
  });

  if (matchError) {
    return { error: matchError.message };
  }

  const admin = await getAdmin();
  if (admin) {
    const { error: trackError } = await supabase
      .from("matches")
      .update({ created_by: admin.id })
      .eq("id", matchId);
    // The match itself is saved; only the "added by" note failed.
    if (trackError) console.error("Failed to record created_by for match", matchId, trackError);
  }

  revalidatePath(`/sessions/${data.session_id}`);
  revalidatePath("/analytics");
  revalidatePath("/players");
  revalidatePath("/");
  return { success: true, matchId: matchId };
}

export async function deleteMatch(matchId: string, sessionId: string) {
  if (!(await getIsAdmin())) return { error: "Unauthorized" };

  const supabase = createAdminClient();

  const { error } = await supabase.rpc("delete_match_with_elo", {
    p_match_id: matchId,
  });

  if (error) {
    return { error: error.message };
  }

  revalidatePath(`/sessions/${sessionId}`);
  revalidatePath("/analytics");
  revalidatePath("/players");
  revalidatePath("/");
  return { success: true };
}

export async function updateMatch(
  matchId: string,
  data: {
    session_id: string;
    match_type?: "singles" | "doubles";
    is_ranked?: boolean;
    best_of: number;
    team1_id?: string | null;
    team2_id?: string | null;
    winning_team_id?: string | null;
    games?: { game_number: number; pair1_id: string; pair2_id: string; pair1_score: number; pair2_score: number; winning_pair_id?: string | null }[];
  }
) {
  if (!(await getIsAdmin())) return { error: "Unauthorized" };

  const supabase = createAdminClient();

  const parsed = matchSchema.safeParse(data);
  if (!parsed.success) {
    return { error: parsed.error.issues[0].message };
  }

  if (data.games && data.games.length > 0) {
    for (const game of data.games) {
      const gameParsed = matchGameSchema.safeParse({ ...game, match_id: matchId });
      if (!gameParsed.success) {
        return { error: `Game ${game.game_number}: ${gameParsed.error.issues[0].message}` };
      }
    }
  }

  const { error: matchError } = await supabase.rpc("update_match_with_elo", {
    p_match_id: matchId,
    p_best_of: parsed.data.best_of,
    p_team1_id: parsed.data.team1_id || null,
    p_team2_id: parsed.data.team2_id || null,
    p_winning_team_id: parsed.data.winning_team_id || null,
    p_games: data.games || [],
    p_match_type: parsed.data.match_type || "doubles",
    p_is_ranked: parsed.data.is_ranked ?? true,
  });

  if (matchError) {
    return { error: matchError.message };
  }

  const admin = await getAdmin();
  if (admin) {
    const { error: trackError } = await supabase
      .from("matches")
      .update({ updated_by: admin.id, updated_at: new Date().toISOString() })
      .eq("id", matchId);
    // The edit itself is saved; only the "edited by" note failed.
    if (trackError) console.error("Failed to record updated_by for match", matchId, trackError);
  }

  revalidatePath(`/sessions/${data.session_id}`);
  revalidatePath("/analytics");
  revalidatePath("/players");
  revalidatePath("/");
  return { success: true };
}

// ==================== MONTHLY SNAPSHOT ACTIONS ====================

/**
 * Snapshot leaderboard for a given month (YYYY-MM, e.g. "2026-06").
 * Queries all completed sets in that month, computes per-player stats,
 * and upserts into monthly_snapshots. Safe to call multiple times
 * (upsert overwrites with latest data).
 */
export async function snapshotMonth(yearMonth: string) {
  if (!(await getIsAdmin())) return { error: "Unauthorized" };

  // Validate format
  if (!/^\d{4}-\d{2}$/.test(yearMonth)) {
    return { error: "Invalid month format. Use YYYY-MM." };
  }

  const supabase = createAdminClient();

  // First day of month as DATE for the snapshot record
  const monthDate = `${yearMonth}-01`;

  // Completed sets with the session date (the month a match belongs to) and
  // whether any player is temporary (those sets count as half), matching
  // snapshot_previous_month() in the database.
  const { data: rawGames, error: gamesError } = await supabase
    .from("match_games")
    .select(
      `pair1_id, pair2_id, winning_pair_id,
       pair1:pairs!match_games_pair1_id_fkey(player1_id, player2_id, player1:players!pairs_player1_id_fkey(is_temporary), player2:players!pairs_player2_id_fkey(is_temporary)),
       pair2:pairs!match_games_pair2_id_fkey(player1_id, player2_id, player1:players!pairs_player1_id_fkey(is_temporary), player2:players!pairs_player2_id_fkey(is_temporary)),
       match:matches!match_games_match_id_fkey(created_at, session:sessions(date))`
    )
    .not("winning_pair_id", "is", null);

  if (gamesError) return { error: gamesError.message };

  const games = (rawGames ?? []) as unknown as (MonthlyGame & { match: MonthlyMatch | null })[];
  const monthGames = games.filter((g) => g.match && matchMonth(g.match) === yearMonth);

  const stats = new Map<string, { won: number; played: number }>();
  const add = (id: string, weight: number, won: boolean) => {
    const s = stats.get(id) ?? { won: 0, played: 0 };
    s.played += weight;
    if (won) s.won += weight;
    stats.set(id, s);
  };

  for (const g of monthGames) {
    const pair1Players = [g.pair1?.player1_id, g.pair1?.player2_id].filter((v): v is string => !!v);
    const pair2Players = [g.pair2?.player1_id, g.pair2?.player2_id].filter((v): v is string => !!v);
    const weight = [g.pair1?.player1, g.pair1?.player2, g.pair2?.player1, g.pair2?.player2].some(
      (p) => p?.is_temporary
    )
      ? 0.5
      : 1;
    const pair1Won = g.winning_pair_id === g.pair1_id;
    for (const id of pair1Players) add(id, weight, pair1Won);
    for (const id of pair2Players) add(id, weight, !pair1Won);
  }

  if (stats.size === 0) {
    return { error: `No completed sets found for ${yearMonth}.` };
  }

  // Build upsert rows
  const rows = Array.from(stats.entries()).map(([player_id, s]) => ({
    month: monthDate,
    player_id,
    sets_played: s.played,
    sets_won: s.won,
    sets_lost: s.played - s.won,
    win_rate: s.played > 0 ? Math.round((s.won / s.played) * 10000) / 100 : 0,
  }));

  const { error: upsertError } = await supabase
    .from("monthly_snapshots")
    .upsert(rows, { onConflict: "month,player_id" });

  if (upsertError) return { error: upsertError.message };

  revalidatePath("/");
  return { success: true, month: yearMonth, players: rows.length };
}

/** Delete a monthly snapshot (admin correction). */
export async function deleteMonthlySnapshot(month: string) {
  if (!(await getIsAdmin())) return { error: "Unauthorized" };

  const supabase = createAdminClient();
  const { error } = await supabase
    .from("monthly_snapshots")
    .delete()
    .eq("month", `${month}-01`);

  if (error) return { error: error.message };

  revalidatePath("/");
  return { success: true };
}

// ==================== SESSION SCHEDULE ACTIONS ====================

export type ScheduleMatchInput = {
  match_order: number;
  t1_player1_id: string;
  t1_player2_id: string;
  t2_player1_id: string;
  t2_player2_id: string;
  sitting_out_player_id: string | null;
};

/**
 * Replace the planned schedule for a session.
 * Deletes any existing schedule rows then inserts the new ones atomically.
 */
export async function saveSessionSchedule(
  sessionId: string,
  matches: ScheduleMatchInput[]
) {
  if (!(await getIsAdmin())) return { error: "Unauthorized" };

  const supabase = createAdminClient();

  // Delete existing schedule for this session
  const { error: delErr } = await supabase
    .from("session_schedule")
    .delete()
    .eq("session_id", sessionId);

  if (delErr) return { error: delErr.message };

  if (matches.length === 0) {
    revalidatePath(`/sessions/${sessionId}`);
    return { success: true };
  }

  const rows = matches.map((m) => ({
    session_id: sessionId,
    match_order: m.match_order,
    t1_player1_id: m.t1_player1_id,
    t1_player2_id: m.t1_player2_id,
    t2_player1_id: m.t2_player1_id,
    t2_player2_id: m.t2_player2_id,
    sitting_out_player_id: m.sitting_out_player_id,
  }));

  const { error: insErr } = await supabase.from("session_schedule").insert(rows);
  if (insErr) return { error: insErr.message };

  // ── Auto-create pairs in the pairs table ──────────────────────────────────
  // Collect all unique player pairs from the schedule (normalise order so A+B
  // and B+A are the same row), then upsert — ignore conflicts so we don't
  // overwrite pairs that were already recorded in earlier matches.
  const pairSet = new Set<string>();
  const pairRows: { session_id: string; player1_id: string; player2_id: string }[] = [];

  for (const m of matches) {
    const addPair = (a: string, b: string) => {
      const [p1, p2] = [a, b].sort();
      const key = `${p1}|${p2}`;
      if (!pairSet.has(key)) {
        pairSet.add(key);
        pairRows.push({ session_id: sessionId, player1_id: p1, player2_id: p2 });
      }
    };
    addPair(m.t1_player1_id, m.t1_player2_id);
    addPair(m.t2_player1_id, m.t2_player2_id);
  }

  if (pairRows.length > 0) {
    const { error: pairErr } = await supabase
      .from("pairs")
      .upsert(pairRows, { onConflict: "player1_id,player2_id,session_id", ignoreDuplicates: true });
    if (pairErr) return { error: pairErr.message };
  }

  revalidatePath(`/sessions/${sessionId}`);
  return { success: true };
}

/** Remove the planned schedule from a session (admin action). */
export async function deleteSessionSchedule(sessionId: string) {
  if (!(await getIsAdmin())) return { error: "Unauthorized" };

  const supabase = createAdminClient();
  const { error } = await supabase
    .from("session_schedule")
    .delete()
    .eq("session_id", sessionId);

  if (error) return { error: error.message };

  revalidatePath(`/sessions/${sessionId}`);
  return { success: true };
}
