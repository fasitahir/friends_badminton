"use server";

import { getIsAdmin } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { sanitizeDbError } from "@/lib/errors";
import { revalidateSessions } from "@/lib/revalidation";
import { sessionSchema, uuidSchema } from "@/lib/validations";

function parseSessionFormData(formData: FormData) {
  return sessionSchema.safeParse({
    name: formData.get("name"),
    date: formData.get("date"),
    notes: formData.get("notes") || null,
  });
}

export async function createSession(formData: FormData) {
  if (!(await getIsAdmin())) return { error: "Unauthorized" };

  const parsed = parseSessionFormData(formData);
  if (!parsed.success) {
    return { error: parsed.error.issues[0].message };
  }

  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("sessions")
    .insert(parsed.data)
    .select("id")
    .single();

  if (error || !data) {
    return { error: sanitizeDbError(error, "Could not create session.", "createSession") };
  }

  revalidateSessions(data.id);
  return { success: true, sessionId: data.id };
}

export async function updateSession(id: string, formData: FormData) {
  if (!(await getIsAdmin())) return { error: "Unauthorized" };

  const idParsed = uuidSchema.safeParse(id);
  if (!idParsed.success) return { error: "Invalid session ID" };

  const parsed = parseSessionFormData(formData);
  if (!parsed.success) {
    return { error: parsed.error.issues[0].message };
  }

  const supabase = createAdminClient();
  const { error } = await supabase
    .from("sessions")
    .update(parsed.data)
    .eq("id", idParsed.data);

  if (error) {
    return { error: sanitizeDbError(error, "Could not update session.", "updateSession") };
  }

  revalidateSessions(idParsed.data);
  return { success: true };
}

export async function deleteSession(id: string) {
  if (!(await getIsAdmin())) return { error: "Unauthorized" };

  const idParsed = uuidSchema.safeParse(id);
  if (!idParsed.success) return { error: "Invalid session ID" };

  const supabase = createAdminClient();
  const { error } = await supabase.rpc("delete_session_with_elo", {
    p_session_id: idParsed.data,
  });

  if (error) {
    return { error: sanitizeDbError(error, "Could not delete session.", "deleteSession") };
  }

  revalidateSessions(idParsed.data);
  return { success: true };
}
