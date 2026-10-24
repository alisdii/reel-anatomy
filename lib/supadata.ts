// Fetch a video's transcript from Supadata.
// Docs: https://docs.supadata.ai/api-reference/endpoint/transcript/transcript

import { AppError } from "./errors";

const API_BASE = "https://api.supadata.ai/v1";
const POLL_INTERVAL_MS = 2000;
const POLL_TIMEOUT_MS = 4 * 60 * 1000;

type TranscriptBody = { content?: string; lang?: string };
type JobBody = TranscriptBody & {
  status: "queued" | "active" | "completed" | "failed";
  error?: { message?: string } | null;
};

export type Transcript = { text: string; lang: string };

// Validate the URL and strip tracking params (?utm_source=…, igsh=…) that platforms add when sharing.
export function cleanVideoUrl(raw: string): string {
  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    throw new AppError("That doesn't look like a link. Paste the full URL of a reel or video.", 400);
  }
  if (!["http:", "https:"].includes(url.protocol)) {
    throw new AppError("The link must start with http:// or https://", 400);
  }
  if (/(^|\.)(instagram|tiktok)\.com$/.test(url.hostname)) {
    url.search = "";
    url.hash = "";
  }
  return url.toString();
}

async function supadata<T>(path: string): Promise<{ status: number; body: T }> {
  const apiKey = process.env.SUPADATA_API_KEY;
  if (!apiKey || apiKey.startsWith("paste-")) {
    throw new AppError("SUPADATA_API_KEY is missing. Add it to your .env file and restart the app.", 500);
  }

  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, { headers: { "x-api-key": apiKey }, cache: "no-store" });
  } catch {
    throw new AppError("Couldn't reach Supadata. Check your connection and try again.", 502);
  }

  const body = await res.json().catch(() => ({}));
  if (res.status === 206) {
    throw new AppError("No transcript available. The video may have no speech (music only).", 422);
  }
  if (!res.ok) {
    throw new AppError(supadataMessage(res.status, body), res.status === 429 ? 429 : 502);
  }
  return { status: res.status, body: body as T };
}

function supadataMessage(status: number, body: { message?: string; error?: string }) {
  switch (status) {
    case 401:
      return "Supadata rejected your API key. Check SUPADATA_API_KEY in .env.";
    case 402:
      return "Your Supadata credits are used up. Upgrade or wait for the quota to reset.";
    case 404:
      return "Supadata couldn't find that video. Is it public?";
    case 429:
      return "Supadata rate limit hit. Wait a minute and try again.";
    default:
      return `Supadata error (${status}): ${body.message || body.error || "unknown error"}`;
  }
}

// Long videos are processed as a background job; poll until it finishes.
async function waitForJob(jobId: string): Promise<TranscriptBody> {
  const deadline = Date.now() + POLL_TIMEOUT_MS;
  while (Date.now() < deadline) {
    await new Promise((r) => setTimeout(r, POLL_INTERVAL_MS));
    const { body } = await supadata<JobBody>(`/transcript/${jobId}`);
    if (body.status === "completed") return body;
    if (body.status === "failed") {
      throw new AppError(`Supadata couldn't transcribe this video: ${body.error?.message || "unknown error"}`, 502);
    }
  }
  throw new AppError("Timed out waiting for the transcript. Try again in a minute.", 504);
}

export async function getTranscript(videoUrl: string): Promise<Transcript> {
  const params = new URLSearchParams({ url: videoUrl, text: "true", mode: "auto" });
  const first = await supadata<TranscriptBody & { jobId?: string }>(`/transcript?${params}`);
  const result = first.status === 202 && first.body.jobId ? await waitForJob(first.body.jobId) : first.body;

  const text = (result.content || "").trim();
  if (!text) throw new AppError("No speech found in this video.", 422);
  return { text, lang: result.lang || "unknown" };
}
