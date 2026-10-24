"use server";

import { redirect } from "next/navigation";
import type { AuthState } from "@/lib/auth-types";
import { isAdmin, type Role } from "@/lib/auth";
import { isAuthConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";
import { fieldErrors, loginSchema } from "@/lib/validation";

// Only paths inside the admin panel; anything else falls back to the overview.
const adminNext = (value: FormDataEntryValue | null) => {
  const v = typeof value === "string" ? value : "";
  return v.startsWith("/admin") && !v.startsWith("/admin/login") ? v : "/admin";
};

export async function adminSignIn(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const values = { email: String(formData.get("email") ?? "") };
  if (!isAuthConfigured()) return { message: "Login isn't set up on the server.", values };

  const parsed = loginSchema.safeParse({ email: values.email, password: String(formData.get("password") ?? "") });
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error), values };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) {
    if (error.status === 429) return { message: "Too many attempts. Wait a few minutes and try again.", values };
    return { message: "That email and password don't match an admin account.", values };
  }

  // Signed in, but only admins may continue; everyone else is signed straight back out.
  const { data: profile } = await supabase.from("profiles").select("role").eq("id", data.user.id).maybeSingle();
  if (!profile || !isAdmin(profile.role as Role)) {
    await supabase.auth.signOut();
    return { message: "That email and password don't match an admin account.", values };
  }
  redirect(adminNext(formData.get("next")));
}
