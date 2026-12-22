import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";
import { issueMobileToken } from "@/lib/mobile-auth";
import { json, preflight, readJson } from "@/lib/mobile-api";
import {
  buildLoginLimitKey,
  checkLoginRateLimit,
  clearLoginAttempts,
  delayFailedLogin,
  recordFailedLogin,
} from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

const bodySchema = z.object({
  username: z.string().trim().min(1).max(100),
  password: z.string().min(1).max(200),
});

export function OPTIONS(request: Request) {
  return preflight(request);
}

/** Exchange admin credentials for an app token. Same check as the website login. */
export async function POST(request: Request) {
  const parsed = bodySchema.safeParse(await readJson(request));
  if (!parsed.success) {
    return json(request, { error: "Enter your username and password." }, 400);
  }

  const ip = request.headers.get("x-forwarded-for") ?? request.headers.get("x-real-ip");
  const limitKey = buildLoginLimitKey(ip, parsed.data.username);
  const gate = checkLoginRateLimit(limitKey);
  if (!gate.allowed) {
    return json(
      request,
      { error: `Too many login attempts. Try again in ${Math.ceil(gate.retryAfterSeconds / 60)} minute(s).` },
      429
    );
  }

  const { data, error } = await createAdminClient().rpc("verify_admin_login", {
    p_username: parsed.data.username,
    p_password: parsed.data.password,
  });

  const admin = Array.isArray(data) ? data[0] : null;
  if (error || !admin) {
    recordFailedLogin(limitKey);
    await delayFailedLogin();
    return json(request, { error: "That username and password don't match." }, 401);
  }

  clearLoginAttempts(limitKey);
  const { token, expiresAt } = await issueMobileToken({ id: admin.id, username: admin.username, role: admin.role });
  return json(request, { token, expiresAt, admin: { username: admin.username, role: admin.role } });
}
