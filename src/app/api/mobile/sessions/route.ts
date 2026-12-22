import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";
import { getMobileAdmin } from "@/lib/mobile-auth";
import { json, preflight, readJson, unauthorized } from "@/lib/mobile-api";
import { sanitizeDbError } from "@/lib/errors";
import { revalidateSessions } from "@/lib/revalidation";

export const dynamic = "force-dynamic";

const bodySchema = z.object({
  /** Made on the phone; the same upload creates at most one session. */
  client_ref: z.string().uuid(),
  name: z.string().trim().min(1, "Give the session a name").max(100, "Name too long"),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be YYYY-MM-DD"),
  notes: z.string().trim().max(500, "Notes too long").nullable().optional(),
});

export function OPTIONS(request: Request) {
  return preflight(request);
}

/**
 * Create a session, or return the one that already exists:
 *  - the same upload sent again (same client_ref), or
 *  - another admin already created a session with this name on this date.
 */
export async function POST(request: Request) {
  if (!(await getMobileAdmin(request))) return unauthorized(request);

  const parsed = bodySchema.safeParse(await readJson(request));
  if (!parsed.success) {
    return json(request, { error: parsed.error.issues[0].message }, 400);
  }
  const s = parsed.data;
  const supabase = createAdminClient();

  const { data: byRef } = await supabase.from("sessions").select("id").eq("client_ref", s.client_ref).maybeSingle();
  if (byRef) return json(request, { sessionId: byRef.id, existing: true });

  const { data: sameDay } = await supabase.from("sessions").select("id").eq("date", s.date).ilike("name", s.name.replace(/[\\%_]/g, (ch) => `\\${ch}`)).limit(1).maybeSingle();
  if (sameDay) return json(request, { sessionId: sameDay.id, existing: true });

  const { data, error } = await supabase
    .from("sessions")
    .insert({ name: s.name, date: s.date, notes: s.notes || null, client_ref: s.client_ref })
    .select("id")
    .single();

  if (error?.code === "23505") {
    const { data: again } = await supabase.from("sessions").select("id").eq("client_ref", s.client_ref).maybeSingle();
    if (again) return json(request, { sessionId: again.id, existing: true });
  }
  if (error || !data) {
    return json(request, { error: sanitizeDbError(error, "Could not create the session.", "mobile.sessions.POST") }, 500);
  }

  revalidateSessions(data.id);
  return json(request, { sessionId: data.id, existing: false }, 201);
}
