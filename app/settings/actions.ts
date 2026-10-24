"use server";

import { createClient as createPlainClient } from "@supabase/supabase-js";
import { redirect } from "next/navigation";
import { z } from "zod";
import type { FormState } from "@/components/dashboard/form-kit";
import { deleteAccount } from "@/lib/admin";
import { getCurrentUser } from "@/lib/auth";
import { AppError } from "@/lib/errors";
import { siteUrl } from "@/lib/site-url";
import { supabaseKey, supabaseUrl } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";

const field = (formData: FormData, key: string) => String(formData.get(key) ?? "");
const emailSchema = z.string().trim().toLowerCase().pipe(z.email("Enter a valid email address.").max(254, "That email is too long."));

async function me() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/settings");
  return user;
}

// Checks the current password without touching the browser's session cookies.
async function passwordMatches(email: string, password: string): Promise<boolean> {
  if (!password) return false;
  const plain = createPlainClient(supabaseUrl, supabaseKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { error } = await plain.auth.signInWithPassword({ email, password });
  return !error;
}

export async function changePassword(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await me();
  const current = field(formData, "current");
  const next = field(formData, "next");
  if (next.length < 8) return { error: "Use at least 8 characters for the new password." };
  if (next.length > 72) return { error: "Use 72 characters or fewer." };
  if (next !== field(formData, "confirm")) return { error: "The two new passwords don't match." };
  if (next === current) return { error: "The new password is the same as the current one." };
  if (!(await passwordMatches(user.email, current))) return { error: "Your current password isn't right." };

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password: next });
  if (error) {
    if (error.code === "weak_password") return { error: "That password is too easy to guess. Try a longer one." };
    console.error("changePassword failed:", error.code, error.message);
    return { error: "Couldn't change your password. Try again in a moment." };
  }
  return { ok: true, message: "Password changed." };
}

export async function changeEmail(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await me();
  const parsed = emailSchema.safeParse(field(formData, "email"));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Enter a valid email address." };
  const email = parsed.data;
  if (email === user.email.toLowerCase()) return { error: "That's already your email." };
  if (!(await passwordMatches(user.email, field(formData, "password")))) return { error: "Your password isn't right." };

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ email }, { emailRedirectTo: `${await siteUrl()}/auth/callback?next=/settings` });
  if (error) {
    if (error.code === "email_exists") return { error: "Another account already uses that email." };
    if (error.status === 429) return { error: "Too many emails sent. Wait a few minutes and try again." };
    console.error("changeEmail failed:", error.code, error.message);
    return { error: "Couldn't start the email change. Try again in a moment." };
  }
  return { ok: true, message: `Check ${email} (and possibly your current inbox) for a confirmation link. Your email changes once you click it.` };
}

export async function deleteMyAccount(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await me();
  if (user.role === "owner") return { error: "The owner account can't be deleted." };
  if (field(formData, "confirm").trim().toLowerCase() !== user.email.toLowerCase()) {
    return { error: "Type your email exactly to confirm." };
  }
  if (!(await passwordMatches(user.email, field(formData, "password")))) return { error: "Your password isn't right." };

  try {
    // Removes the login and everything that cascades from it (profile, history, usage, notes).
    await deleteAccount(user.id);
  } catch (err) {
    return { error: err instanceof AppError ? err.message : "Couldn't delete your account. Try again in a moment." };
  }
  // The session now points at a deleted user; clear the cookies locally.
  const supabase = await createClient();
  await supabase.auth.signOut({ scope: "local" }).catch(() => {});
  redirect("/");
}
