import { cache } from "react";
import { notFound } from "next/navigation";
import { isAuthConfigured } from "./supabase/config";
import { createClient } from "./supabase/server";

export type Role = "owner" | "admin" | "user";
// usageLimit: total breakdowns allowed; null = unlimited. suspended: an admin restricted the account.
export type CurrentUser = {
  id: string;
  email: string;
  firstName: string;
  role: Role;
  usageLimit: number | null;
  suspended: boolean;
};

export const isAdmin = (role: Role) => role === "owner" || role === "admin";

// Verified on the server with getClaims(); never trust the cookie alone.
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  if (!isAuthConfigured()) return null;
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims?.sub) return null;
  const meta = (claims.user_metadata ?? {}) as { first_name?: string };
  // Role and limit come from the database (users can't edit them), never from the token's metadata.
  const { data: profile } = await supabase.from("profiles").select("role, usage_limit, suspended_at").eq("id", claims.sub).maybeSingle();
  return {
    id: claims.sub,
    email: String(claims.email ?? ""),
    firstName: meta.first_name ?? "",
    role: (profile?.role as Role | undefined) ?? "user",
    usageLimit: profile ? profile.usage_limit : 0,
    suspended: Boolean(profile?.suspended_at),
  };
});

// For admin pages and actions: anyone who isn't an admin gets a plain 404, so the page doesn't reveal it exists.
export async function requireAdmin(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user || !isAdmin(user.role)) notFound();
  return user;
}

export async function requireOwner(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (user?.role !== "owner") notFound();
  return user;
}

// Used by the API routes: they spend your Supadata and OpenRouter credits, so only signed-in users get through.
// In development without Supabase keys the tool stays usable; in production a missing config fails closed.
export async function guardApi(): Promise<Response | null> {
  if (!isAuthConfigured()) {
    return process.env.NODE_ENV === "production"
      ? Response.json({ error: "Login isn't configured on the server." }, { status: 503 })
      : null;
  }
  return (await getCurrentUser()) ? null : Response.json({ error: "Please log in to use this." }, { status: 401 });
}

// Only allow redirects to paths inside this app (blocks open-redirect tricks like //evil.com).
export function safeNext(value: FormDataEntryValue | string | null | undefined): string {
  const v = typeof value === "string" ? value : "";
  return v.startsWith("/") && !v.startsWith("//") && !v.startsWith("/\\") ? v : "/app";
}
