"use server";

import { getIsAdmin } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { sanitizeDbError } from "@/lib/errors";
import { revalidateSnapshots } from "@/lib/revalidation";
import { yearMonthSchema } from "@/lib/validations";
import { matchMonth, type MonthlyGame, type MonthlyMatch } from "@/lib/monthly";

export async function snapshotMonth(yearMonth: string) {
  if (!(await getIsAdmin())) return { error: "Unauthorized" };

  const parsed = yearMonthSchema.safeParse(yearMonth);
  if (!parsed.success) {
    return { error: "Invalid month format. Use YYYY-MM." };
  }

  const validMonth = parsed.data;
  const supabase = createAdminClient();
  const monthDate = `${validMonth}-01`;

  const { data: rawGames, error: gamesError } = await supabase
    .from("match_games")
    .select(
      `pair1_id, pair2_id, winning_pair_id,
       pair1:pairs!match_games_pair1_id_fkey(player1_id, player2_id, player1:players!pairs_player1_id_fkey(is_temporary), player2:players!pairs_player2_id_fkey(is_temporary)),
       pair2:pairs!match_games_pair2_id_fkey(player1_id, player2_id, player1:players!pairs_player1_id_fkey(is_temporary), player2:players!pairs_player2_id_fkey(is_temporary)),
       match:matches!match_games_match_id_fkey(created_at, session:sessions(date))`
    )
    .not("winning_pair_id", "is", null);

  if (gamesError) {
    return { error: sanitizeDbError(gamesError, "Could not load match games.", "snapshotMonth") };
  }

  const games = (rawGames ?? []) as unknown as (MonthlyGame & { match: MonthlyMatch | null })[];
  const monthGames = games.filter((g) => g.match && matchMonth(g.match) === validMonth);

  const stats = new Map<string, { won: number; played: number }>();
  const add = (id: string, weight: number, won: boolean) => {
    const s = stats.get(id) ?? { won: 0, played: 0 };
    s.played += weight;
    if (won) s.won += weight;
    stats.set(id, s);
  };

  for (const g of monthGames) {
    const pair1Players = [g.pair1?.player1_id, g.pair1?.player2_id].filter(
      (v): v is string => !!v
    );
    const pair2Players = [g.pair2?.player1_id, g.pair2?.player2_id].filter(
      (v): v is string => !!v
    );
    const weight = [
      g.pair1?.player1,
      g.pair1?.player2,
      g.pair2?.player1,
      g.pair2?.player2,
    ].some((p) => p?.is_temporary)
      ? 0.5
      : 1;
    const pair1Won = g.winning_pair_id === g.pair1_id;
    for (const id of pair1Players) add(id, weight, pair1Won);
    for (const id of pair2Players) add(id, weight, !pair1Won);
  }

  if (stats.size === 0) {
    return { error: `No completed sets found for ${validMonth}.` };
  }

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

  if (upsertError) {
    return { error: sanitizeDbError(upsertError, "Could not save monthly snapshot.", "snapshotMonth.upsert") };
  }

  revalidateSnapshots();
  return { success: true, month: validMonth, players: rows.length };
}

export async function deleteMonthlySnapshot(month: string) {
  if (!(await getIsAdmin())) return { error: "Unauthorized" };

  const parsed = yearMonthSchema.safeParse(month);
  if (!parsed.success) {
    return { error: "Invalid month format. Use YYYY-MM." };
  }

  const supabase = createAdminClient();
  const { error } = await supabase
    .from("monthly_snapshots")
    .delete()
    .eq("month", `${parsed.data}-01`);

  if (error) {
    return { error: sanitizeDbError(error, "Could not delete monthly snapshot.", "deleteMonthlySnapshot") };
  }

  revalidateSnapshots();
  return { success: true };
}
