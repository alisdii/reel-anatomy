import { AppError } from "./errors";
import type { Breakdown } from "./breakdown";
import { createClient } from "./supabase/server";

export type HistoryItem = {
  id: string;
  url: string;
  lang: string;
  transcript: string;
  breakdown: Breakdown;
  model: string | null;
  at: string;
};

export const HISTORY_LIMIT = 12;

// All three run as the signed-in user, so the database's row-level rules decide what they can touch.
export async function listHistory(): Promise<HistoryItem[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("breakdowns")
    .select("id, url, lang, transcript, breakdown, model, created_at")
    .order("created_at", { ascending: false })
    .limit(HISTORY_LIMIT);
  if (error) {
    console.error("listHistory failed:", error.code, error.message);
    throw new AppError("Couldn't load your history.", 502);
  }
  return data.map((r) => ({
    id: r.id,
    url: r.url,
    lang: r.lang,
    transcript: r.transcript,
    breakdown: r.breakdown as Breakdown,
    model: r.model,
    at: r.created_at,
  }));
}

export async function saveBreakdown(entry: {
  url: string;
  lang: string;
  transcript: string;
  breakdown: Breakdown;
  model: string;
}): Promise<void> {
  const supabase = await createClient();
  // Same link again replaces the old entry and moves it to the top; user_id fills in from the session.
  const { error } = await supabase
    .from("breakdowns")
    .upsert({ ...entry, created_at: new Date().toISOString() }, { onConflict: "user_id,url" });
  if (error) throw new Error(`${error.code}: ${error.message}`);
}

export async function deleteBreakdown(id: string): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase.from("breakdowns").delete().eq("id", id);
  if (error) {
    console.error("deleteBreakdown failed:", error.code, error.message);
    throw new AppError("Couldn't delete that entry.", 502);
  }
}
