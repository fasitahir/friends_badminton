import "server-only";

import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import { Admin } from "./supabase/types";

export type AdminSession = Pick<Admin, "id" | "username" | "role">;

const COOKIE_NAME = "admin_session";
const LEGACY_COOKIE_NAME = "admin_auth";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 30; // 30 days

export function getSecretKey(): Uint8Array {
  const secret = process.env.ADMIN_SESSION_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error(
      "ADMIN_SESSION_SECRET must be set to a random string of at least 32 characters"
    );
  }
  return new TextEncoder().encode(secret);
}

/** Issue a signed session cookie for a verified admin. */
export async function createAdminSession(admin: AdminSession): Promise<void> {
  const token = await new SignJWT({ username: admin.username, role: admin.role })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(admin.id)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_TTL_SECONDS}s`)
    .sign(getSecretKey());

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
 * Returns the signed-in admin, or null. Only a cookie whose signature and
 * expiry verify against ADMIN_SESSION_SECRET is accepted.
 */
export async function getAdmin(): Promise<AdminSession | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) return null;

  try {
    const { payload } = await jwtVerify(token, getSecretKey(), {
      algorithms: ["HS256"],
    });
    const role = payload.role;
    if (
      typeof payload.sub !== "string" ||
      typeof payload.username !== "string" ||
      (role !== "admin" && role !== "superadmin")
    ) {
      return null;
    }
    return { id: payload.sub, username: payload.username, role };
  } catch {
    return null;
  }
}

export async function getIsAdmin() {
  const admin = await getAdmin();
  return !!admin;
}

export async function getIsSuperAdmin() {
  const admin = await getAdmin();
  return admin?.role === "superadmin";
}
