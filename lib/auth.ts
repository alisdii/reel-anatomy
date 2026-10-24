import { cache } from "react";
import { isAuthConfigured } from "./supabase/config";
import { createClient } from "./supabase/server";

export type CurrentUser = { id: string; email: string; firstName: string };

// Verified on the server with getClaims(); never trust the cookie alone.
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  if (!isAuthConfigured()) return null;
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims?.sub) return null;
  const meta = (claims.user_metadata ?? {}) as { first_name?: string };
  return { id: claims.sub, email: String(claims.email ?? ""), firstName: meta.first_name ?? "" };
});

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
