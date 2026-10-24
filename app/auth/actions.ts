"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { safeNext } from "@/lib/auth";
import type { AuthState } from "@/lib/auth-types";
import { isAuthConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";
import { fieldErrors, loginSchema, signupSchema } from "@/lib/validation";

const NOT_CONFIGURED =
  "Login isn't set up yet. Add your Supabase keys to the .env file and restart the app (see supabase/schema.sql).";

const text = (formData: FormData, key: string) => String(formData.get(key) ?? "");

async function siteUrl() {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

export async function signIn(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const values = { email: text(formData, "email") };
  if (!isAuthConfigured()) return { message: NOT_CONFIGURED, values };

  const parsed = loginSchema.safeParse({ email: values.email, password: text(formData, "password") });
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error), values };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) {
    if (error.code === "email_not_confirmed") {
      return { message: "Confirm your email first. We sent you a link when you signed up.", values };
    }
    if (error.status === 429 || error.code === "over_request_rate_limit") {
      return { message: "Too many attempts. Wait a few minutes and try again.", values };
    }
    if (error.code === "invalid_credentials") {
      return { message: "That email and password don't match. Check them and try again.", values };
    }
    return { message: "We couldn't log you in. Try again in a moment.", values };
  }
  redirect(safeNext(formData.get("next")));
}

export async function signUp(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const values = {
    firstName: text(formData, "firstName"),
    surname: text(formData, "surname"),
    age: text(formData, "age"),
    phoneCountry: text(formData, "phoneCountry"),
    phone: text(formData, "phone"),
    email: text(formData, "email"),
  };
  if (!isAuthConfigured()) return { message: NOT_CONFIGURED, values };

  const parsed = signupSchema.safeParse({ ...values, password: text(formData, "password") });
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error), values };
  const { firstName, surname, age, phone, email, password } = parsed.data;

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: `${await siteUrl()}/auth/callback`,
      // Copied into the profiles table by a database trigger (see supabase/schema.sql).
      data: { first_name: firstName, surname, age, phone },
    },
  });

  if (error) {
    if (error.code === "user_already_exists") {
      return { fieldErrors: { email: "An account with this email already exists. Try logging in." }, values };
    }
    if (error.code === "weak_password") {
      return { fieldErrors: { password: "That password is too easy to guess. Try a longer one." }, values };
    }
    if (error.code === "over_email_send_rate_limit" || error.status === 429) {
      return { message: "Too many sign-up emails were sent. Wait a while and try again.", values };
    }
    console.error("signUp failed:", error.code, error.message);
    return { message: "We couldn't create your account. Check your details and try again.", values };
  }

  // Email confirmation off: Supabase signs them in straight away.
  if (data.session) redirect("/app");
  return { checkEmail: email, values: {} };
}

export async function signOut() {
  if (isAuthConfigured()) {
    const supabase = await createClient();
    await supabase.auth.signOut();
  }
  redirect("/login");
}
