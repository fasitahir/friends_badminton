import "server-only";

import { createClient } from "@supabase/supabase-js";

/**
 * Supabase client with the service-role key. It bypasses row level security,
 * so it must only run on the server, and only after the caller has been
 * checked with getIsAdmin() (or, for login, to verify credentials).
 *
 * The public anon key is read-only under the RLS policies in
 * migration 014; every write goes through this client.
 */
export function createAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) {
    throw new Error(
      "NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set on the server"
    );
  }
  return createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
