-- 016: Offline sync support for the Android app
--
-- The app saves matches and sessions on the phone first and uploads them when
-- it has a connection. A weak connection can make it send the same upload
-- twice, so every upload carries an id made on the phone (client_ref). The
-- unique index guarantees each id is stored at most once.
--
-- record_match_once() wraps record_match_with_elo() so the "already saved?"
-- check and the save happen in one transaction, under a lock on that id.
-- Rows saved by the website keep client_ref NULL (allowed many times).

BEGIN;

ALTER TABLE matches  ADD COLUMN IF NOT EXISTS client_ref UUID;
ALTER TABLE sessions ADD COLUMN IF NOT EXISTS client_ref UUID;

CREATE UNIQUE INDEX IF NOT EXISTS matches_client_ref_key  ON matches  (client_ref) WHERE client_ref IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS sessions_client_ref_key ON sessions (client_ref) WHERE client_ref IS NOT NULL;

CREATE OR REPLACE FUNCTION record_match_once(
  p_client_ref  UUID,
  p_session_id  UUID,
  p_best_of     INTEGER,
  p_games       JSONB,
  p_match_type  TEXT,
  p_is_ranked   BOOLEAN,
  p_created_by  UUID
)
RETURNS TABLE (saved_match_id UUID, already_saved BOOLEAN)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_id UUID;
BEGIN
  -- Two copies of the same upload arriving together wait here, one at a time.
  PERFORM pg_advisory_xact_lock(hashtextextended(p_client_ref::TEXT, 16));

  SELECT m.id INTO v_id FROM matches m WHERE m.client_ref = p_client_ref;
  IF v_id IS NOT NULL THEN
    RETURN QUERY SELECT v_id, TRUE;
    RETURN;
  END IF;

  v_id := record_match_with_elo(p_session_id, p_best_of, NULL, NULL, NULL, p_games, p_match_type, p_is_ranked);

  UPDATE matches SET client_ref = p_client_ref, created_by = p_created_by WHERE id = v_id;

  RETURN QUERY SELECT v_id, FALSE;
END;
$$;

-- Server only, like every other function since migration 014.
REVOKE EXECUTE ON FUNCTION record_match_once(UUID, UUID, INTEGER, JSONB, TEXT, BOOLEAN, UUID) FROM PUBLIC, anon, authenticated;
GRANT  EXECUTE ON FUNCTION record_match_once(UUID, UUID, INTEGER, JSONB, TEXT, BOOLEAN, UUID) TO service_role;

COMMIT;
