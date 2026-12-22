import { SignJWT, jwtVerify } from "jose";
import type { Admin } from "./supabase/types";

export type AdminSession = Pick<Admin, "id" | "username" | "role">;

export const WEB_SESSION_AUDIENCE = "shuttle-web";
export const SESSION_TTL_SECONDS = 60 * 60 * 24 * 30; // 30 days

export function getSecretKey(): Uint8Array {
  const secret = process.env.ADMIN_SESSION_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error(
      "ADMIN_SESSION_SECRET must be set to a random string of at least 32 characters"
    );
  }
  return new TextEncoder().encode(secret);
}

export async function signWebAdminToken(
  admin: AdminSession,
  secretKey: Uint8Array = getSecretKey()
): Promise<string> {
  return new SignJWT({ username: admin.username, role: admin.role })
    .setProtectedHeader({ alg: "HS256" })
    .setAudience(WEB_SESSION_AUDIENCE)
    .setSubject(admin.id)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_TTL_SECONDS}s`)
    .sign(secretKey);
}

export async function verifyWebAdminToken(
  token: string,
  secretKey: Uint8Array = getSecretKey()
): Promise<AdminSession | null> {
  try {
    const { payload } = await jwtVerify(token, secretKey, {
      algorithms: ["HS256"],
      audience: WEB_SESSION_AUDIENCE,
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
