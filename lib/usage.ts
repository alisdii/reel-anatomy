import "server-only";
import { isAdmin, type CurrentUser } from "./auth";
import { AppError } from "./errors";
import { createAdminClient } from "./supabase/admin";
import { isAdminConfigured } from "./supabase/config";

// limit null = unlimited (owner, admins, or a user whose limit was removed).
export type Usage = { used: number; limit: number | null };

function client() {
  if (!isAdminConfigured()) {
    // Fail closed: without the key we can't count usage, so we don't hand out free credits.
    throw new AppError("Usage limits aren't set up on the server (SUPABASE_SERVICE_ROLE_KEY is missing).", 503);
  }
  return createAdminClient();
}

// Only successful breakdowns count; failed attempts are logged but free.
export async function getUsage(user: CurrentUser): Promise<Usage> {
  const { count, error } = await client()
    .from("usage_events")
    .select("id", { count: "exact", head: true })
    .eq("user_id", user.id)
    .eq("status", "ok");
  if (error) {
    console.error("getUsage failed:", error.code, error.message);
    throw new AppError("Couldn't check your usage. Try again in a moment.", 502);
  }
  return { used: count ?? 0, limit: isAdmin(user.role) ? null : user.usageLimit };
}

export async function assertCanUse(user: CurrentUser): Promise<Usage> {
  if (user.suspended) throw new AppError("Your account is restricted. Contact the admin if you think this is a mistake.", 403);
  const usage = await getUsage(user);
  if (usage.limit !== null && usage.used >= usage.limit) {
    throw new AppError(
      `You've used all ${usage.limit} of your breakdowns. Ask an admin if you need more.`,
      403
    );
  }
  return usage;
}

export type UseRecord = {
  userId: string;
  url: string;
  status: "ok" | "error";
  model?: string | null;
  lang?: string;
  transcript?: string;
  breakdown?: unknown;
  error?: string;
};

// Logging must never break the request it describes, so failures are only reported in the terminal.
export async function recordUse(entry: UseRecord) {
  const { error } = await client().from("usage_events").insert({
    user_id: entry.userId,
    url: entry.url.slice(0, 2048),
    status: entry.status,
    model: entry.model?.slice(0, 200) ?? null,
    lang: entry.lang?.slice(0, 20) ?? null,
    transcript: entry.transcript?.slice(0, 200_000) ?? null,
    breakdown: entry.breakdown ?? null,
    error: entry.error?.slice(0, 500) ?? null,
  });
  if (error) console.error("recordUse failed:", error.code, error.message);
}

// The message the user saw, so the admin sees the same thing.
export const errorText = (err: unknown) => (err instanceof AppError ? err.message : "Unexpected server error");
