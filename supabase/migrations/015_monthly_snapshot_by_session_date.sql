-- 015: Monthly snapshots use the session date, not when a match was recorded
--
-- snapshot_previous_month() bucketed matches by matches.created_at (UTC), so a
-- match entered after midnight UTC on the 1st, or added days later, landed in
-- the wrong month. It now uses sessions.date, matching the app's live
-- leaderboard and snapshotMonth action (src/lib/monthly.ts).

CREATE OR REPLACE FUNCTION snapshot_previous_month()
RETURNS void
LANGUAGE plpgsql
AS $$
DECLARE
  v_month_start  DATE;
  v_month_end    DATE;
  v_month_label  DATE;   -- first day of previous month stored as DATE
BEGIN
  -- Previous month boundaries (UTC)
  v_month_start := date_trunc('month', now() - interval '1 month')::date;
  v_month_end   := date_trunc('month', now())::date;           -- exclusive
  v_month_label := v_month_start;

  -- Upsert per-player stats for previous month
  INSERT INTO monthly_snapshots (month, player_id, sets_played, sets_won, sets_lost, win_rate)
  SELECT
    v_month_label                                             AS month,
    p.player_id,
    SUM(mg.weight)                                            AS sets_played,
    SUM(CASE WHEN ((mg.pair1_id = p.pair_id AND mg.winning_pair_id = mg.pair1_id)
         OR (mg.pair2_id = p.pair_id AND mg.winning_pair_id = mg.pair2_id)) THEN mg.weight ELSE 0 END) AS sets_won,
    SUM(CASE WHEN ((mg.pair1_id = p.pair_id AND mg.winning_pair_id <> mg.pair1_id)
         OR (mg.pair2_id = p.pair_id AND mg.winning_pair_id <> mg.pair2_id)) THEN mg.weight ELSE 0 END) AS sets_lost,
    ROUND(
      (SUM(CASE WHEN ((mg.pair1_id = p.pair_id AND mg.winning_pair_id = mg.pair1_id)
         OR (mg.pair2_id = p.pair_id AND mg.winning_pair_id = mg.pair2_id)) THEN mg.weight ELSE 0 END)
      / NULLIF(SUM(mg.weight), 0)) * 100,
      2
    )                                                         AS win_rate
  FROM (
    SELECT mg_inner.*,
      (CASE WHEN EXISTS (
        SELECT 1 FROM pairs p1 
        JOIN players pl1 ON pl1.id IN (p1.player1_id, p1.player2_id)
        WHERE p1.id IN (mg_inner.pair1_id, mg_inner.pair2_id) AND pl1.is_temporary = true
      ) THEN 0.5 ELSE 1.0 END) AS weight
    FROM match_games mg_inner
  ) mg
  -- a match belongs to the month of its session date
  JOIN matches m ON m.id = mg.match_id
  JOIN sessions s ON s.id = m.session_id
  -- expand each game into one or two rows: one per player
  JOIN (
    SELECT id AS pair_id, player1_id AS player_id FROM pairs
    UNION ALL
    SELECT id AS pair_id, player2_id AS player_id FROM pairs WHERE player2_id IS NOT NULL
  ) p ON p.pair_id IN (mg.pair1_id, mg.pair2_id)
  WHERE mg.winning_pair_id IS NOT NULL                        -- completed sets only
    AND s.date >= v_month_start
    AND s.date <  v_month_end
  GROUP BY p.player_id
  ON CONFLICT (month, player_id)
  DO UPDATE SET
    sets_played = EXCLUDED.sets_played,
    sets_won    = EXCLUDED.sets_won,
    sets_lost   = EXCLUDED.sets_lost,
    win_rate    = EXCLUDED.win_rate;

  RAISE NOTICE 'Monthly snapshot done for %', v_month_label;
END;
$$;

-- Keep the function server-only (migration 014).
REVOKE EXECUTE ON FUNCTION snapshot_previous_month() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION snapshot_previous_month() TO service_role;
