import "server-only";

import { revalidatePath } from "next/cache";

/**
 * Shared bits for the /api/mobile route handlers.
 *
 * Native apps send no Origin, so CORS does not apply to them. The only
 * browser that needs it is the Expo web preview during development, so the
 * header is added in development only.
 */
const DEV_ORIGINS = new Set(["http://localhost:8081", "http://127.0.0.1:8081"]);

function corsHeaders(request: Request): Record<string, string> {
  const origin = request.headers.get("origin");
  if (process.env.NODE_ENV !== "development" || !origin || !DEV_ORIGINS.has(origin)) return {};
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Methods": "GET, POST, PATCH, DELETE, OPTIONS",
    "Access-Control-Allow-Headers": "authorization, content-type",
    Vary: "Origin",
  };
}

export function json(request: Request, body: unknown, status = 200) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store", ...corsHeaders(request) } });
}

export function preflight(request: Request) {
  return new Response(null, { status: 204, headers: corsHeaders(request) });
}

export function unauthorized(request: Request) {
  return json(request, { error: "Sign in again to continue." }, 401);
}

export async function readJson(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    return null;
  }
}

/** Same pages the website's server actions refresh after a match changes. */
export function revalidateAfterMatch(sessionId: string) {
  revalidatePath(`/sessions/${sessionId}`);
  revalidatePath("/sessions");
  revalidatePath("/analytics");
  revalidatePath("/players");
  revalidatePath("/records");
  revalidatePath("/");
}
