import "server-only";

import { cache } from "react";
import { cookies } from "next/headers";
import { createAdminClient } from "./supabase/admin";
import {
  getSecretKey,
  SESSION_TTL_SECONDS,
  signWebAdminToken,
  verifyWebAdminToken,
  type AdminSession,
} from "./auth-token";

export { getSecretKey, type AdminSession };

const COOKIE_NAME = "admin_session";
const LEGACY_COOKIE_NAME = "admin_auth";

/** Issue a signed session cookie for a verified admin. */
export async function createAdminSession(admin: AdminSession): Promise<void> {
  const token = await signWebAdminToken(admin);

  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
  // Drop the old unsigned cookie if the browser still has it.
  cookieStore.delete(LEGACY_COOKIE_NAME);
}

export async function deleteAdminSession(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(COOKIE_NAME);
  cookieStore.delete(LEGACY_COOKIE_NAME);
}

/**
 * Returns the signed-in admin, or null.
 *
 * Verifies:
 *  1. HS256 signature, expiry, and strict `aud: "shuttle-web"` claim.
 *  2. Live admin existence and current role in the `admins` table so deleted
 *     or demoted admins take effect immediately rather than waiting 30 days.
 *
 * Wrapped in React `cache()` so repeated checks within a single render hit
 * cookies() and Postgres at most once.
 */
export const getAdmin = cache(async (): Promise<AdminSession | null> => {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) return null;

  const claims = await verifyWebAdminToken(token);
  if (!claims) return null;

  try {
    const supabase = createAdminClient();
    const { data: liveAdmin, error } = await supabase
      .from("admins")
      .select("id, username, role")
      .eq("id", claims.id)
      .maybeSingle();

    if (error || !liveAdmin) return null;
    if (liveAdmin.role !== "admin" && liveAdmin.role !== "superadmin") return null;

    return {
      id: liveAdmin.id,
      username: liveAdmin.username,
      role: liveAdmin.role,
    };
  } catch (err) {
    console.error("[auth.getAdmin] Failed to verify admin in database:", err);
    return null;
  }
});

export async function getIsAdmin(): Promise<boolean> {
  const admin = await getAdmin();
  return !!admin;
}

export async function getIsSuperAdmin(): Promise<boolean> {
  const admin = await getAdmin();
  return admin?.role === "superadmin";
}
