"use server";

import { getIsAdmin } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { sanitizeDbError } from "@/lib/errors";
import { revalidatePlayers } from "@/lib/revalidation";
import { playerSchema, uuidSchema } from "@/lib/validations";

function parsePlayerFormData(formData: FormData) {
  const hasLeft = formData.get("has_left") === "on";
  const leftAtRaw = formData.get("left_at");
  const leftAt = hasLeft
    ? typeof leftAtRaw === "string" && leftAtRaw.trim()
      ? leftAtRaw.trim()
      : new Date().toISOString().slice(0, 10)
    : null;

  return playerSchema.safeParse({
    name: formData.get("name"),
    nickname: formData.get("nickname") || null,
    is_temporary: formData.get("is_temporary") === "on",
    has_left: hasLeft,
    left_at: leftAt,
  });
}

export async function createPlayer(formData: FormData) {
  if (!(await getIsAdmin())) return { error: "Unauthorized" };

  const parsed = parsePlayerFormData(formData);
  if (!parsed.success) {
    return { error: parsed.error.issues[0].message };
  }

  const supabase = createAdminClient();
  const { error } = await supabase.from("players").insert(parsed.data);

  if (error) {
    return { error: sanitizeDbError(error, "Could not create player.", "createPlayer") };
  }

  revalidatePlayers();
  return { success: true };
}

export async function updatePlayer(id: string, formData: FormData) {
  if (!(await getIsAdmin())) return { error: "Unauthorized" };

  const idParsed = uuidSchema.safeParse(id);
  if (!idParsed.success) return { error: "Invalid player ID" };

  const parsed = parsePlayerFormData(formData);
  if (!parsed.success) {
    return { error: parsed.error.issues[0].message };
  }

  const supabase = createAdminClient();
  const { error } = await supabase
    .from("players")
    .update(parsed.data)
    .eq("id", idParsed.data);

  if (error) {
    return { error: sanitizeDbError(error, "Could not update player.", "updatePlayer") };
  }

  revalidatePlayers(idParsed.data);
  return { success: true };
}

export async function deletePlayer(id: string) {
  if (!(await getIsAdmin())) return { error: "Unauthorized" };

  const idParsed = uuidSchema.safeParse(id);
  if (!idParsed.success) return { error: "Invalid player ID" };

  const supabase = createAdminClient();
  const { error } = await supabase.from("players").delete().eq("id", idParsed.data);

  if (error) {
    return { error: sanitizeDbError(error, "Could not delete player.", "deletePlayer") };
  }

  revalidatePlayers(idParsed.data);
  return { success: true };
}
