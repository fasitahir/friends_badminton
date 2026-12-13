-- 014: Lock down authentication and database access
--
-- Before this migration every table (including admins, with plain-text
-- passwords) allowed SELECT/INSERT/UPDATE/DELETE to anyone holding the public
-- anon key, and every function could be called through the REST API.
--
-- After it:
--   * admin passwords are stored only as bcrypt hashes;
--   * the admins table is unreachable with the anon/authenticated keys;
--   * all other tables are read-only for anon/authenticated;
--   * functions can only be executed by service_role (the server);
--   * login goes through verify_admin_login(), callable only by service_role.
--
-- The app must be deployed with SUPABASE_SERVICE_ROLE_KEY and
-- ADMIN_SESSION_SECRET set, because all writes now use the service-role key.

BEGIN;

-- ── 1. Hash admin passwords ──────────────────────────────────────────────────
ALTER TABLE admins ADD COLUMN IF NOT EXISTS password_hash TEXT;

UPDATE admins
SET password_hash = extensions.crypt(password, extensions.gen_salt('bf', 10))
WHERE password_hash IS NULL;

ALTER TABLE admins ALTER COLUMN password_hash SET NOT NULL;
ALTER TABLE admins DROP COLUMN password;

-- ── 2. Login check (server only) ─────────────────────────────────────────────
CREATE OR REPLACE FUNCTION verify_admin_login(p_username TEXT, p_password TEXT)
RETURNS TABLE (id UUID, username TEXT, role TEXT)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, extensions
AS $$
  SELECT a.id, a.username, a.role
  FROM admins a
  WHERE a.username = p_username
    AND a.password_hash = extensions.crypt(p_password, a.password_hash);
$$;

-- Helper for creating or resetting an admin from the SQL editor:
--   SELECT set_admin_password('someone', 'a-long-new-password');
CREATE OR REPLACE FUNCTION set_admin_password(p_username TEXT, p_password TEXT)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
BEGIN
  IF length(p_password) < 12 THEN
    RAISE EXCEPTION 'Password must be at least 12 characters';
  END IF;
  INSERT INTO admins (username, password_hash)
  VALUES (p_username, extensions.crypt(p_password, extensions.gen_salt('bf', 10)))
  ON CONFLICT (username)
  DO UPDATE SET password_hash = EXCLUDED.password_hash;
END;
$$;

-- ── 3. Row level security: public read-only, admins private ──────────────────
DO $$
DECLARE
  t   TEXT;
  pol RECORD;
BEGIN
  FOR t IN
    SELECT c.relname
    FROM pg_class c
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public' AND c.relkind = 'r'
  LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);

    -- Drop every existing policy (the old "allow all" ones included).
    FOR pol IN
      SELECT policyname FROM pg_policies WHERE schemaname = 'public' AND tablename = t
    LOOP
      EXECUTE format('DROP POLICY %I ON public.%I', pol.policyname, t);
    END LOOP;

    -- Strip write privileges from the public roles at the grant level too.
    EXECUTE format(
      'REVOKE INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER ON public.%I FROM anon, authenticated',
      t
    );

    IF t = 'admins' THEN
      EXECUTE format('REVOKE ALL ON public.%I FROM anon, authenticated', t);
    ELSE
      EXECUTE format(
        'CREATE POLICY "Public read access" ON public.%I FOR SELECT TO anon, authenticated USING (true)',
        t
      );
    END IF;
  END LOOP;
END;
$$;

-- ── 4. Functions: only the server (service_role) may execute them ────────────
REVOKE EXECUTE ON ALL FUNCTIONS IN SCHEMA public FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO service_role;

-- Same for functions created later by the postgres role.
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC, anon, authenticated;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON TABLES FROM anon, authenticated;

COMMIT;
