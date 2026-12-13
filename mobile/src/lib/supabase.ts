import { createClient, type SupabaseClient } from '@supabase/supabase-js';

// Literal dot access is required: Expo only inlines EXPO_PUBLIC_ vars written this way.
const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

export const supabaseConfigured = Boolean(url && key);

/**
 * Read-only client on the shared Shuttle Stats database. Row level security
 * allows SELECT on every public table except admins, and nothing else, so the
 * publishable key is safe inside the app.
 */
export const supabase: SupabaseClient = supabaseConfigured
  ? createClient(url!, key!, { auth: { persistSession: false, autoRefreshToken: false } })
  : (null as unknown as SupabaseClient);
