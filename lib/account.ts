import "server-only";
import type { CurrentUser } from "./auth";
import { AppError } from "./errors";
import { createClient } from "./supabase/server";
import { EVENT_COLUMNS, toEvent, type UsageEvent } from "./usage-events";

// The signed-in user's own data. Runs as the user, so row-level security limits it to their rows.

export type Profile = { firstName: string; surname: string; age: number; phone: string; joined: string };

export async function getMyProfile(user: CurrentUser): Promise<Profile | null> {
  const supabase = await createClient();
  const { data } = await supabase.from("profiles").select("first_name, surname, age, phone, created_at").eq("id", user.id).maybeSingle();
  return data && { firstName: data.first_name, surname: data.surname, age: data.age, phone: data.phone, joined: data.created_at };
}

export async function listMyEvents(): Promise<UsageEvent[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("usage_events").select(EVENT_COLUMNS).order("created_at", { ascending: false });
  if (error) {
    console.error("listMyEvents failed:", error.code, error.message);
    throw new AppError("Couldn't load your history.", 502);
  }
  return (data ?? []).map(toEvent);
}
