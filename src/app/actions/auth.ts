"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createAdminSession, deleteAdminSession } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { loginSchema } from "@/lib/validations";
import {
  buildLoginLimitKey,
  checkLoginRateLimit,
  clearLoginAttempts,
  delayFailedLogin,
  recordFailedLogin,
} from "@/lib/rate-limit";

export async function login(formData: FormData) {
  const parsed = loginSchema.safeParse({
    username: formData.get("username"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0].message };
  }

  const headerStore = await headers();
  const ip = headerStore.get("x-forwarded-for") ?? headerStore.get("x-real-ip");
  const limitKey = buildLoginLimitKey(ip, parsed.data.username);

  const gate = checkLoginRateLimit(limitKey);
  if (!gate.allowed) {
    return {
      error: `Too many login attempts. Try again in ${Math.ceil(gate.retryAfterSeconds / 60)} minute(s).`,
    };
  }

  const supabase = createAdminClient();
  const { data, error } = await supabase.rpc("verify_admin_login", {
    p_username: parsed.data.username,
    p_password: parsed.data.password,
  });

  const admin = Array.isArray(data) ? data[0] : null;
  if (error || !admin) {
    recordFailedLogin(limitKey);
    await delayFailedLogin();
    return { error: "Invalid username or password" };
  }

  clearLoginAttempts(limitKey);
  await createAdminSession({ id: admin.id, username: admin.username, role: admin.role });
  revalidatePath("/", "layout");

  return { success: true };
}

export async function logout() {
  await deleteAdminSession();
  revalidatePath("/", "layout");
  redirect("/");
}
