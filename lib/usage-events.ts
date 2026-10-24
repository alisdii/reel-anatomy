import type { Breakdown } from "./breakdown";

// One logged breakdown attempt: the link someone submitted and what they got back.
export type UsageEvent = {
  id: string;
  userId: string;
  url: string;
  status: "ok" | "error";
  model: string | null;
  lang: string | null;
  transcript: string | null;
  breakdown: Breakdown | null;
  error: string | null;
  at: string;
};

export const EVENT_COLUMNS = "id, user_id, url, status, model, lang, transcript, breakdown, error, created_at";

export function toEvent(r: Record<string, unknown>): UsageEvent {
  return {
    id: r.id as string,
    userId: r.user_id as string,
    url: (r.url as string) ?? "",
    status: r.status as "ok" | "error",
    model: (r.model as string) ?? null,
    lang: (r.lang as string) ?? null,
    transcript: (r.transcript as string) ?? null,
    breakdown: (r.breakdown as Breakdown) ?? null,
    error: (r.error as string) ?? null,
    at: r.created_at as string,
  };
}

