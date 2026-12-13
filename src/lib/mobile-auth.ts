import "server-only";

import { SignJWT, jwtVerify } from "jose";
import { getSecretKey, type AdminSession } from "./auth";
import { createAdminClient } from "./supabase/admin";

/**
 * Bearer tokens for the Shuttle Stats Android app.
 *
 * The website uses an httpOnly cookie; a native app cannot, so it receives a
 * signed token instead and sends it as `Authorization: Bearer <token>`. Same
 * secret as the cookie, but a separate audience, so the two are not
 * interchangeable on the mobile API.
 */
const AUDIENCE = "shuttle-mobile";
const TTL_SECONDS = 60 * 60 * 24 * 30; // 30 days

export async function issueMobileToken(admin: AdminSession): Promise<{ token: string; expiresAt: string }> {
  const expires = Math.floor(Date.now() / 1000) + TTL_SECONDS;
  const token = await new SignJWT({ username: admin.username, role: admin.role })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(admin.id)
    .setAudience(AUDIENCE)
    .setIssuedAt()
    .setExpirationTime(expires)
    .sign(getSecretKey());
  return { token, expiresAt: new Date(expires * 1000).toISOString() };
}

/**
 * Returns the admin behind a request's bearer token, or null.
 * The admin must still exist in the database, so removing an admin
 * revokes their app access immediately rather than at token expiry.
 */
export async function getMobileAdmin(request: Request): Promise<AdminSession | null> {
  const header = request.headers.get("authorization") ?? "";
  const match = /^Bearer\s+(.+)$/i.exec(header);
  if (!match) return null;

  let session: AdminSession;
  try {
    const { payload } = await jwtVerify(match[1], getSecretKey(), {
      algorithms: ["HS256"],
      audience: AUDIENCE,
    });
    const role = payload.role;
    if (typeof payload.sub !== "string" || typeof payload.username !== "string" || (role !== "admin" && role !== "superadmin")) {
      return null;
    }
    session = { id: payload.sub, username: payload.username, role };
  } catch {
    return null;
  }

  const { data } = await createAdminClient().from("admins").select("id, role").eq("id", session.id).maybeSingle();
  if (!data) return null;
  return { ...session, role: data.role };
}
