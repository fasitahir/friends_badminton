import { getMobileAdmin } from "@/lib/mobile-auth";
import { json, preflight, unauthorized } from "@/lib/mobile-api";

export const dynamic = "force-dynamic";

export function OPTIONS(request: Request) {
  return preflight(request);
}

/** Lets the app confirm a stored token is still valid (and the admin still exists). */
export async function GET(request: Request) {
  const admin = await getMobileAdmin(request);
  if (!admin) return unauthorized(request);
  return json(request, { admin: { username: admin.username, role: admin.role } });
}
