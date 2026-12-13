import type { NextRequest } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";
import { getMobileAdmin } from "@/lib/mobile-auth";
import { json, preflight, revalidateAfterMatch, unauthorized } from "@/lib/mobile-api";

export const dynamic = "force-dynamic";

export function OPTIONS(request: Request) {
  return preflight(request);
}

/** Delete a match and roll back its Elo changes (delete_match_with_elo), as the website does. */
export async function DELETE(request: NextRequest, ctx: RouteContext<"/api/mobile/matches/[id]">) {
  if (!(await getMobileAdmin(request))) return unauthorized(request);

  const { id } = await ctx.params;
  if (!z.string().uuid().safeParse(id).success) {
    return json(request, { error: "Unknown match." }, 400);
  }

  const supabase = createAdminClient();
  const { data: match } = await supabase.from("matches").select("session_id").eq("id", id).maybeSingle();
  if (!match) return json(request, { error: "That match was already removed." }, 404);

  const { error } = await supabase.rpc("delete_match_with_elo", { p_match_id: id });
  if (error) return json(request, { error: error.message }, 500);

  revalidateAfterMatch(match.session_id);
  return json(request, { ok: true });
}
